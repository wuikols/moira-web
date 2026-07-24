import { redirect } from "next/navigation";

// WhatsApp se movió a Mensajería (pestaña "WhatsApp") — redirect para no
// romper accesos directos guardados.
export default function WhatsappPage() {
  redirect("/admin/mensajeria/whatsapp");
}
