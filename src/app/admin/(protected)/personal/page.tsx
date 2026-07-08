import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import PersonalFreelanceTable from "@/components/admin/PersonalFreelanceTable";
import type { PersonalFreelance } from "@/types";

export const metadata: Metadata = { title: "Personal freelance | Admin" };
export const revalidate = 0;

export default async function PersonalPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("personal_freelance")
    .select("*, personal_freelance_documentos(*)")
    .order("nombre");

  const personal = (data ?? []) as PersonalFreelance[];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-foreground">Personal freelance</h1>
        <Link
          href="/admin/personal/nuevo"
          className="inline-flex items-center px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Nuevo freelancer
        </Link>
      </div>

      <PersonalFreelanceTable personal={personal} />
    </div>
  );
}
