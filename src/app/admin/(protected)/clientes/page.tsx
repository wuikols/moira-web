import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import ClientesManager from "@/components/admin/ClientesManager";
import type { Cliente } from "@/types";

export const metadata: Metadata = { title: "Clientes | Admin" };
export const revalidate = 0;

export default async function ClientesPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("clientes").select("*").order("created_at", { ascending: false });

  const clientes = (data ?? []) as Cliente[];

  return <ClientesManager clientes={clientes} />;
}
