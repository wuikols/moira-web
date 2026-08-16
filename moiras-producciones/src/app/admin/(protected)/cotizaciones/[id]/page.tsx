import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { esUsuarioAdmin } from "@/lib/crm/auth";
import { calcularEstadoHitos } from "@/lib/pagos/calcularEstadoHitos";
import PagosTab from "@/components/admin/PagosTab";
import { ArrowLeft, Download, Phone, Mail } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { formatDate, formatFolio } from "@/lib/utils";
import CotizacionActions from "@/components/admin/CotizacionActions";
import PropuestasHistorial from "@/components/admin/PropuestasHistorial";
import PropuestaForm from "@/components/admin/PropuestaForm";
import ContratosHistorial from "@/components/admin/ContratosHistorial";
import ContratoForm from "@/components/admin/ContratoForm";
import ActividadTimeline, { type Actividad } from "@/components/admin/ActividadTimeline";
import IniciarFichaTecnicaButton from "@/components/admin/IniciarFichaTecnicaButton";
import FichaTecnicaEventoEditor from "@/components/admin/FichaTecnicaEventoEditor";
import RfqForm from "@/components/admin/RfqForm";
import RfqsHistorial from "@/components/admin/RfqsHistorial";
import type {
  Cliente,
  Cotizacion,
  Contrato,
  ContratoHito,
  Propuesta,
  UsuarioCrmBasico,
  FichaTecnicaEvento,
  Pago,
  Proveedor,
  Rfq,
} from "@/types";
import { getServicio } from "@/config/servicios";
import ClienteCotizanteForm from "@/components/admin/ClienteCotizanteForm";

export const revalidate = 0;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Solicitud ${id.slice(0, 8)} | Admin` };
}

export default async function CotizacionDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: c, error } = await supabase
    .from("cotizaciones")
    .select("*")
    .eq("id", id)
    .single<Cotizacion>();

  if (error || !c) notFound();

  const { data: puedeEliminar } = await supabase.rpc("has_permission", {
    p_recurso: "leads",
    p_accion: "delete",
  });

  const { data: puedeEditar } = await supabase.rpc("has_permission", {
    p_recurso: "leads",
    p_accion: "edit",
  });

  const { data: puedeCrearFicha } = await supabase.rpc("has_permission", {
    p_recurso: "ficha_tecnica",
    p_accion: "create",
  });

  const { data: puedeEditarFicha } = await supabase.rpc("has_permission", {
    p_recurso: "ficha_tecnica",
    p_accion: "edit",
  });

  const { data: usuarios } = await supabase
    .from("usuarios_crm")
    .select("id, username, nombre_completo")
    .eq("activo", true)
    .order("nombre_completo");

  const { data: propuestas } = await supabase
    .from("propuestas")
    .select("*, propuesta_items(*)")
    .eq("cotizacion_id", id)
    .order("numero_version", { ascending: false });

  const { data: contratos } = await supabase
    .from("contratos")
    .select("*, contrato_hitos(*)")
    .eq("cotizacion_id", id)
    .order("numero_version", { ascending: false });

  const contratoFirmado = (contratos as Contrato[] | null)?.find((ct) => ct.estado === "firmado");

  const { data: puedeVerPagos } = await supabase.rpc("has_permission", {
    p_recurso: "pagos",
    p_accion: "read",
  });
  const { data: puedeCrearPagos } = await supabase.rpc("has_permission", {
    p_recurso: "pagos",
    p_accion: "create",
  });
  const { data: puedeEliminarPagos } = await supabase.rpc("has_permission", {
    p_recurso: "pagos",
    p_accion: "delete",
  });

  // El estado de los hitos (pendiente/parcial/pagado) se calcula siempre con
  // el cliente admin — cualquiera que vea la Solicitud lo ve, aunque no
  // tenga permiso "pagos" (que solo gobierna ver el detalle de cada pago).
  let hitosConEstado: ReturnType<typeof calcularEstadoHitos> = [];
  let pagosDelContrato: Pago[] = [];
  if (contratoFirmado) {
    const admin = createAdminClient();
    const { data: pagosData } = await admin
      .from("pagos")
      .select("*")
      .eq("contrato_id", contratoFirmado.id)
      .order("fecha_pago", { ascending: true });

    pagosDelContrato = (pagosData ?? []) as Pago[];
    hitosConEstado = calcularEstadoHitos(
      (contratoFirmado.contrato_hitos ?? []) as ContratoHito[],
      pagosDelContrato
    );
  }

  const propuestaAprobadaSinContrato = (propuestas as Propuesta[] | null)?.find(
    (p) => p.estado === "aprobada" && !contratos?.some((c) => c.propuesta_id === p.id)
  );

  const { data: fichaTecnica } = await supabase
    .from("fichas_tecnicas")
    .select("*, ficha_tecnica_items(*), ficha_tecnica_fotos(*)")
    .eq("cotizacion_id", id)
    .maybeSingle<FichaTecnicaEvento>();

  let planoExportadoUrl: string | null = null;
  if (fichaTecnica?.plano_exportado_path) {
    const { data: signed } = await supabase.storage
      .from("ficha-tecnica")
      .createSignedUrl(fichaTecnica.plano_exportado_path, 60);
    planoExportadoUrl = signed?.signedUrl ?? null;
  }

  const { count: proyectosCount } = await supabase
    .from("proyectos")
    .select("id", { count: "exact", head: true })
    .eq("cotizacion_id", id);

  const { data: puedeVerProveedores } = await supabase.rpc("has_permission", {
    p_recurso: "rfqs",
    p_accion: "read",
  });

  let proveedores: Proveedor[] = [];
  let rfqs: Rfq[] = [];
  if (puedeVerProveedores) {
    const [{ data: proveedoresData }, { data: rfqsData }] = await Promise.all([
      supabase.from("proveedores").select("*, proveedor_documentos(*)").eq("activo", true).order("nombre"),
      supabase
        .from("rfqs")
        .select("*, rfq_items(*), proveedor:proveedores(nombre)")
        .eq("cotizacion_id", id)
        .order("created_at", { ascending: false }),
    ]);
    proveedores = (proveedoresData ?? []) as Proveedor[];
    rfqs = (rfqsData ?? []) as Rfq[];
  }

  // Decisión #7: elegible para eliminar de verdad solo si nunca avanzó de
  // estado y no tiene propuesta, contrato ni proyecto asociado.
  const puedeEliminarDeVerdad =
    c.estado === "nueva" && !propuestas?.length && !contratos?.length && !proyectosCount;

  const esAdmin = await esUsuarioAdmin();

  let cliente: Cliente | null = null;
  if (c.cliente_id) {
    const { data } = await supabase
      .from("clientes")
      .select("*")
      .eq("id", c.cliente_id)
      .maybeSingle<Cliente>();
    cliente = data ?? null;
  }

  // Actividad de la cotización + de sus propuestas y contratos
  const idsRelacionados = [
    id,
    ...(propuestas ?? []).map((p) => p.id),
    ...(contratos ?? []).map((ct) => ct.id),
    ...(fichaTecnica ? [fichaTecnica.id] : []),
  ];
  const { data: actividades } = await supabase
    .from("actividades")
    .select("id, tipo, actor_tipo, actor_id, datos, created_at")
    .in("entidad_id", idsRelacionados)
    .order("created_at", { ascending: false });

  // Resuelve el nombre de cada usuario que aparece como actor de alguna
  // actividad — se guarda actor_id pero no el nombre, así que si el usuario
  // se elimina después el historial igual muestra "Usuario eliminado" en vez
  // de quedar en blanco.
  const idsActores = Array.from(
    new Set((actividades ?? []).map((a) => a.actor_id).filter((v): v is string => Boolean(v)))
  );
  const actorNombres: Record<string, string> = {};
  if (idsActores.length > 0) {
    const { data: actores } = await supabase
      .from("usuarios_crm")
      .select("id, nombre_completo")
      .in("id", idsActores);
    for (const u of actores ?? []) {
      actorNombres[u.id] = u.nombre_completo;
    }
  }

  const cambiosRecientes = (actividades ?? []).filter(
    (a) => a.tipo === "lead_editado" && a.datos && Array.isArray((a.datos as { cambios?: unknown }).cambios)
  );

  return (
    <div className="max-w-7xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin/cotizaciones"
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-foreground">
            {c.nombre_cliente}
            {c.nombre_pareja && ` & ${c.nombre_pareja}`}
          </h1>
          <p className="text-sm text-muted-foreground">
            {formatFolio(c.folio)} · Recibida el {formatDate(c.created_at)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Contenido principal en tabs */}
        <div className="lg:col-span-3 min-w-0">
          <Tabs defaultValue="resumen">
            <TabsList className="mb-4">
              <TabsTrigger value="resumen">Resumen</TabsTrigger>
              <TabsTrigger value="ficha-tecnica">Ficha Técnica</TabsTrigger>
              {puedeVerProveedores && (
                <TabsTrigger value="proveedores">
                  Proveedores{rfqs.length ? ` (${rfqs.length})` : ""}
                </TabsTrigger>
              )}
              <TabsTrigger value="propuestas">
                Cotizaciones{propuestas?.length ? ` (${propuestas.length})` : ""}
              </TabsTrigger>
              <TabsTrigger value="contratos">
                Contratos{contratos?.length ? ` (${contratos.length})` : ""}
              </TabsTrigger>
              {contratoFirmado && <TabsTrigger value="pagos">Pagos</TabsTrigger>}
              <TabsTrigger value="actividad">Actividad</TabsTrigger>
            </TabsList>

            <TabsContent value="resumen" className="flex flex-col gap-6">
              {/* PDF de la solicitud (servicios marcados por el cliente en la web, sin precios) */}
              <div className="bg-card rounded-xl border border-border p-5 flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-semibold text-foreground">PDF de la solicitud</h2>
                  <p className="text-sm text-muted-foreground">
                    Servicios que el cliente marcó al hacer la solicitud, sin precios.
                  </p>
                </div>
                <a
                  href={`/api/pdf/${id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2 shrink-0")}
                >
                  <Download className="h-3.5 w-3.5" />
                  PDF
                </a>
              </div>

              {/* Contacto */}
              <div className="bg-card rounded-xl border border-border p-5">
                <h2 className="font-semibold text-foreground mb-4">Contacto</h2>
                <div className="flex flex-col gap-3">
                  <a
                    href={`mailto:${c.email}`}
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    <Mail className="h-4 w-4" />
                    {c.email}
                  </a>
                  <a
                    href={`https://wa.me/${c.telefono.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    <Phone className="h-4 w-4" />
                    {c.telefono}
                  </a>
                </div>
              </div>

              {/* Detalles del evento */}
              <div className="bg-card rounded-xl border border-border p-5">
                <h2 className="font-semibold text-foreground mb-4">Detalles del evento</h2>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Tipo</p>
                    <p className="font-medium capitalize">{c.tipo_evento}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Fecha</p>
                    <p className="font-medium">{c.fecha_evento}</p>
                  </div>
                  {(c.hora_inicio || c.hora_termino) && (
                    <div>
                      <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Horario</p>
                      <p className="font-medium">
                        {c.hora_inicio?.slice(0, 5) ?? "?"} – {c.hora_termino?.slice(0, 5) ?? "?"}
                      </p>
                    </div>
                  )}
                  <div>
                    <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Lugar</p>
                    <p className="font-medium">{c.lugar_evento}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Región</p>
                    <p className="font-medium">{c.region}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Invitados</p>
                    <p className="font-medium">{c.num_invitados}</p>
                  </div>
                  {c.presupuesto_estimado && (
                    <div>
                      <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Presupuesto</p>
                      <p className="font-medium">{c.presupuesto_estimado}</p>
                    </div>
                  )}
                </div>

                {c.servicios?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <p className="text-muted-foreground text-xs uppercase tracking-wider mb-2">
                      Servicios solicitados
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {c.servicios.map((s: string) => (
                        <span
                          key={s}
                          className="px-2.5 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium"
                        >
                          {getServicio(s)?.titulo ?? s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {c.descripcion && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <p className="text-muted-foreground text-xs uppercase tracking-wider mb-2">
                      Descripción
                    </p>
                    <p className="text-sm text-foreground leading-relaxed">{c.descripcion}</p>
                  </div>
                )}
              </div>

            </TabsContent>

            <TabsContent value="propuestas" className="flex flex-col gap-6">
              {cliente && <ClienteCotizanteForm cliente={cliente} />}
              <PropuestasHistorial propuestas={(propuestas ?? []) as Propuesta[]} />
              <PropuestaForm cotizacionId={id} />
            </TabsContent>

            <TabsContent value="ficha-tecnica" className="flex flex-col gap-6">
              {fichaTecnica ? (
                <FichaTecnicaEventoEditor
                  ficha={fichaTecnica}
                  puedeEditar={!!puedeEditarFicha}
                  planoExportadoUrl={planoExportadoUrl}
                />
              ) : puedeCrearFicha ? (
                <div className="bg-card rounded-xl border border-border p-8 flex flex-col items-center gap-3 text-center">
                  <p className="text-sm text-muted-foreground max-w-sm">
                    Cargá los ítems que necesita el evento — sirven para pedir cotización a
                    proveedores antes de mandarle la propuesta al cliente, y quedan como Anexo A
                    del contrato. Si más adelante el cliente aprueba una propuesta, sus ítems
                    reemplazan a los que cargues acá.
                  </p>
                  <IniciarFichaTecnicaButton cotizacionId={id} />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground py-8 text-center">
                  Todavía no se ha iniciado la Ficha Técnica del Evento.
                </p>
              )}
            </TabsContent>

            {puedeVerProveedores && (
              <TabsContent value="proveedores" className="flex flex-col gap-6">
                <RfqsHistorial rfqs={rfqs} />
                {fichaTecnica?.ficha_tecnica_items?.length ? (
                  <RfqForm
                    contexto={{ tipo: "cotizacion", id }}
                    items={fichaTecnica.ficha_tecnica_items}
                    proveedores={proveedores}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground py-8 text-center">
                    Cargá los ítems en la pestaña Ficha Técnica antes de pedir cotización a
                    proveedores.
                  </p>
                )}
              </TabsContent>
            )}

            <TabsContent value="contratos" className="flex flex-col gap-6">
              <ContratosHistorial contratos={(contratos ?? []) as Contrato[]} esAdmin={esAdmin} />
              {propuestaAprobadaSinContrato ? (
                <ContratoForm
                  propuestaId={propuestaAprobadaSinContrato.id}
                  montoTotal={propuestaAprobadaSinContrato.monto_total}
                  fichaTecnicaLista={Boolean(fichaTecnica?.ficha_tecnica_items?.length)}
                />
              ) : (
                !contratos?.length && (
                  <p className="text-sm text-muted-foreground py-8 text-center">
                    El contrato se puede generar cuando el cliente apruebe una propuesta.
                  </p>
                )
              )}
            </TabsContent>

            {contratoFirmado && (
              <TabsContent value="pagos">
                <PagosTab
                  contratoId={contratoFirmado.id}
                  hitos={hitosConEstado}
                  pagos={puedeVerPagos ? pagosDelContrato : []}
                  puedeCrear={!!puedeCrearPagos}
                  puedeEliminar={!!puedeEliminarPagos}
                />
              </TabsContent>
            )}

            <TabsContent value="actividad">
              <div className="bg-card rounded-xl border border-border p-5">
                <ActividadTimeline actividades={(actividades ?? []) as Actividad[]} actorNombres={actorNombres} />
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Panel de acciones */}
        <div className="flex flex-col gap-4">
          <CotizacionActions
            cotizacion={c}
            usuarios={(usuarios ?? []) as UsuarioCrmBasico[]}
            puedeEliminar={!!puedeEliminar}
            puedeEliminarDeVerdad={puedeEliminarDeVerdad}
            puedeEditar={!!puedeEditar}
            esAdmin={esAdmin}
            cambiosRecientes={(cambiosRecientes as Actividad[]).slice(0, 3)}
            actorNombres={actorNombres}
          />
        </div>
      </div>
    </div>
  );
}
