import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WhatsappPlantillasManager from "@/components/admin/WhatsappPlantillasManager";
import type { WhatsappPlantilla } from "@/types";

export const metadata: Metadata = { title: "Plantillas de WhatsApp | Admin" };
export const revalidate = 0;

export default async function WhatsappPlantillasPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("whatsapp_plantillas").select("*").order("nombre");

  return (
    <div className="max-w-4xl">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin/whatsapp"
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-foreground">Plantillas de WhatsApp</h1>
          <p className="text-sm text-muted-foreground">
            Cárgalas a mano después de que Meta las apruebe — el nombre debe ser exactamente igual
            al registrado en Meta.
          </p>
        </div>
      </div>

      <WhatsappPlantillasManager plantillasIniciales={(data ?? []) as WhatsappPlantilla[]} />
    </div>
  );
}
