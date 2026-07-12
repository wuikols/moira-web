import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { esUsuarioAdmin } from "@/lib/crm/auth";
import ClientesManager from "@/components/admin/ClientesManager";
import type { Cliente } from "@/types";

export const metadata: Metadata = { title: "Clientes | Admin" };
export const revalidate = 0;

export default async function ClientesPage() {
  const supabase = await createClient();
  const [{ data }, esAdmin] = await Promise.all([
    supabase.from("clientes").select("*").order("created_at", { ascending: false }),
    esUsuarioAdmin(),
  ]);

  const clientes = (data ?? []) as Cliente[];

  return <ClientesManager clientes={clientes} esAdmin={esAdmin} />;
}
