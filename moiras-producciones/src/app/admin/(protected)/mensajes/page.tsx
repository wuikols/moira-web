import { redirect } from "next/navigation";

// Mensajes se movió a Mensajería (pestaña "Mensajes web") — redirect para no
// romper accesos directos guardados.
export default function MensajesPage() {
  redirect("/admin/mensajeria/mensajes-web");
}
