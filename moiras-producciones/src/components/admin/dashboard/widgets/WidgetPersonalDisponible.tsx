import { UserCog } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";

export default async function WidgetPersonalDisponible() {
  const supabase = await createClient();
  const { count } = await supabase
    .from("personal_freelance")
    .select("id", { count: "exact", head: true })
    .eq("activo", true);
  return <WidgetCardKPI href="/admin/personal" icon={UserCog} value={count ?? 0} label="Personal freelance disponible" />;
}
