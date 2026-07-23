import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { esUsuarioAdmin } from "@/lib/crm/auth";
import ConfiguracionLayout from "@/components/admin/ConfiguracionLayout";
import WhatsappPlantillasManager from "@/components/admin/WhatsappPlantillasManager";
import type { WhatsappPlantilla } from "@/types";

export const metadata: Metadata = { title: "WhatsApp | Configuración | Admin" };
export const revalidate = 0;

export default async function ConfiguracionWhatsappPage() {
  const esAdmin = await esUsuarioAdmin();

  if (!esAdmin) {
    return (
      <div className="max-w-lg">
        <h1 className="font-heading text-2xl text-foreground mb-2">WhatsApp</h1>
        <p className="text-muted-foreground">
          Solo administradores pueden ver esta sección.
        </p>
      </div>
    );
  }

  const supabase = await createClient();
  const { data } = await supabase.from("whatsapp_plantillas").select("*").order("nombre");

  return (
    <ConfiguracionLayout activa="whatsapp" esAdmin={esAdmin}>
      <div className="max-w-4xl">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-foreground">Plantillas de WhatsApp</h1>
          <p className="text-sm text-muted-foreground">
            Cárgalas a mano después de que Meta las apruebe — el nombre debe ser exactamente igual
            al registrado en Meta.
          </p>
        </div>

        <WhatsappPlantillasManager plantillasIniciales={(data ?? []) as WhatsappPlantilla[]} />
      </div>
    </ConfiguracionLayout>
  );
}
