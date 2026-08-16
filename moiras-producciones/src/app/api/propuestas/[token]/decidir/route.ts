import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { excedeLimiteEnvios } from "@/lib/rate-limit";
import { renderPropuestaPdfBuffer } from "@/lib/pdf/render-propuesta";
import { enviarCopiaDocumentoPDF } from "@/lib/email/enviar-copia-documento";
import type { ContactoEjecutivo } from "@/lib/crm/contacto-ejecutivo";
import { getConfiguracionSitio } from "@/lib/config-sitio";

const VIGENCIA_DIAS = 15;
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.moirasproducciones.cl";

const decisionSchema = z.object({
  decision: z.enum(["aprobar", "rechazar"]),
  motivo: z.string().trim().max(1000).optional(),
});

type Params = { params: Promise<{ token: string }> };

export async function POST(request: Request, { params }: Params) {
  const { token } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;

  if (await excedeLimiteEnvios(admin, ip, ["propuesta_decision_intento"])) {
    return NextResponse.json(
      { error: "Demasiados intentos. Intenta nuevamente más tarde." },
      { status: 429 }
    );
  }

  const { data: propuesta, error } = await admin
    .from("propuestas")
    .select("id, estado, enviada_en, cotizacion_id, propuesta_items(descripcion, cantidad, precio_unitario, orden)")
    .eq("token", token)
    .single();

  if (error || !propuesta) {
    return NextResponse.json({ error: "Cotización no encontrada" }, { status: 404 });
  }

  if (propuesta.estado === "aprobada" || propuesta.estado === "rechazada") {
    return NextResponse.json(
      { error: "Esta cotización ya fue respondida y no se puede cambiar la decisión." },
      { status: 409 }
    );
  }

  if (propuesta.enviada_en) {
    const vencimiento = new Date(propuesta.enviada_en);
    vencimiento.setDate(vencimiento.getDate() + VIGENCIA_DIAS);
    if (vencimiento < new Date()) {
      return NextResponse.json(
        { error: "Esta cotización ya venció. Contáctanos para recibir una nueva." },
        { status: 410 }
      );
    }
  }

  const nuevoEstado = parsed.data.decision === "aprobar" ? "aprobada" : "rechazada";

  const { error: updateError } = await admin
    .from("propuestas")
    .update({
      estado: nuevoEstado,
      decidida_en: new Date().toISOString(),
      motivo_rechazo: parsed.data.decision === "rechazar" ? parsed.data.motivo || null : null,
    })
    .eq("id", propuesta.id);

  if (updateError) {
    console.error("Error actualizando decisión de propuesta:", updateError);
    return NextResponse.json({ error: "No se pudo registrar tu decisión" }, { status: 500 });
  }

  await admin.from("actividades").insert({
    entidad_tipo: "propuesta",
    entidad_id: propuesta.id,
    tipo: "propuesta_decision_intento",
    actor_tipo: "cliente",
    datos: { decision: parsed.data.decision, motivo: parsed.data.motivo ?? null },
    ip,
  });

  if (parsed.data.decision === "aprobar") {
    // Si la Ficha Técnica ya existía (creada antes para cotizar con
    // proveedores, con ítems cargados a mano), sus ítems se reemplazan por
    // los de la Propuesta recién aprobada — mismo "espejo congelado" de
    // siempre, solo que ahora puede haber un borrador previo que reemplazar.
    const { data: fichaExistente } = await admin
      .from("fichas_tecnicas")
      .select("id")
      .eq("cotizacion_id", propuesta.cotizacion_id)
      .maybeSingle();

    if (fichaExistente) {
      await admin.from("ficha_tecnica_items").delete().eq("ficha_tecnica_id", fichaExistente.id);

      const itemsPropuesta = (propuesta.propuesta_items ?? []) as {
        descripcion: string;
        cantidad: number;
        precio_unitario: number;
        orden: number;
      }[];

      if (itemsPropuesta.length) {
        await admin.from("ficha_tecnica_items").insert(
          itemsPropuesta.map((it) => ({
            ficha_tecnica_id: fichaExistente.id,
            descripcion: it.descripcion,
            cantidad: it.cantidad,
            precio_unitario: it.precio_unitario,
            orden: it.orden,
          }))
        );
      }

      await admin
        .from("fichas_tecnicas")
        .update({ propuesta_id: propuesta.id })
        .eq("id", fichaExistente.id);
    }

    // Se agenda con after() para no sumarle al clic del cliente el tiempo de
    // renderizar el PDF + llamar a Resend. En este punto el estado ya quedó
    // guardado como "aprobada", así que el PDF re-renderizado adentro trae
    // el sello de aceptación (ver PLAN-copia-pdf-firma-cliente.md §0.4).
    after(async () => {
      try {
        const pdf = await renderPropuestaPdfBuffer(admin, token);
        if (!pdf || !pdf.cotizacion.email) return;

        let contacto: ContactoEjecutivo;
        if (pdf.ejecutivo?.email) {
          contacto = {
            nombre: pdf.ejecutivo.nombre_completo,
            email: pdf.ejecutivo.email,
            telefono: pdf.ejecutivo.celular || pdf.ejecutivo.telefono_whatsapp,
          };
        } else {
          const config = await getConfiguracionSitio();
          contacto = {
            nombre: config?.nombre_comercial ? `Equipo ${config.nombre_comercial}` : "Equipo Moiras Producciones",
            email: process.env.EMAIL_EQUIPO ?? config?.email_contacto ?? "ventas@moirasproducciones.cl",
            telefono: config?.telefono ?? process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
          };
        }

        await enviarCopiaDocumentoPDF({
          to: pdf.cotizacion.email,
          subject: "Tu cotización aprobada — Moiras Producciones",
          tituloEmail: "¡Aprobaste tu cotización!",
          preheader: "Adjuntamos tu copia en PDF.",
          mensajeIntro: `Hola <strong>${pdf.cotizacion.nombre_cliente}</strong>, confirmamos que aprobaste tu cotización. Nuestro equipo comenzará a preparar los siguientes pasos para tu evento.`,
          linkVerOnline: `${SITE_URL}/propuesta/${token}`,
          contacto,
          buffer: pdf.buffer,
          filename: pdf.filename,
        });

        await admin.from("actividades").insert({
          entidad_tipo: "propuesta",
          entidad_id: propuesta.id,
          tipo: "propuesta_copia_enviada",
          actor_tipo: "sistema",
          datos: { email: pdf.cotizacion.email },
        });
      } catch (err) {
        console.error("Error enviando copia de cotización aprobada:", err);
      }
    });
  }

  return NextResponse.json({ success: true, estado: nuevoEstado });
}
