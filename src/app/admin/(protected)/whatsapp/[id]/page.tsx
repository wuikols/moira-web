import { redirect } from "next/navigation";

type Props = { params: Promise<{ id: string }> };

// WhatsApp se movió a Mensajería (pestaña "WhatsApp") — redirect para no
// romper accesos directos guardados (ej. notificaciones ya enviadas).
export default async function WhatsappConversacionPage({ params }: Props) {
  const { id } = await params;
  redirect(`/admin/mensajeria/whatsapp/${id}`);
}
