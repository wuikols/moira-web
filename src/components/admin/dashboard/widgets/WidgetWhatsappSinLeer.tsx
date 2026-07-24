import { MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";

export default async function WidgetWhatsappSinLeer() {
  const supabase = await createClient();
  const { count } = await supabase
    .from("whatsapp_conversaciones")
    .select("id", { count: "exact", head: true })
    .eq("leido", false);
  return (
    <WidgetCardKPI
      icon={MessageCircle}
      value={count ?? 0}
      label="Conversaciones de WhatsApp sin leer"
      colorClass="bg-secondary/20 text-secondary"
    />
  );
}
