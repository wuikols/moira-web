import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import PersonalFreelanceForm from "@/components/admin/PersonalFreelanceForm";
import PersonalFreelanceDocumentos from "@/components/admin/PersonalFreelanceDocumentos";
import type { PersonalFreelance, PersonalFreelanceDocumento } from "@/types";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Freelancer ${id.slice(0, 8)} | Admin` };
}

export const revalidate = 0;

export default async function PersonalDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: freelancer, error } = await supabase
    .from("personal_freelance")
    .select("*, personal_freelance_documentos(*)")
    .eq("id", id)
    .single();

  if (error || !freelancer) notFound();

  const { personal_freelance_documentos, ...freelancerData } = freelancer as PersonalFreelance & {
    personal_freelance_documentos: PersonalFreelanceDocumento[];
  };

  return (
    <div className="max-w-5xl">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin/personal"
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-bold text-foreground">{freelancerData.nombre}</h1>
      </div>

      <div className="flex flex-col gap-6">
        <PersonalFreelanceForm freelancer={freelancerData} />
        <PersonalFreelanceDocumentos
          freelancerId={id}
          documentos={personal_freelance_documentos ?? []}
        />
      </div>
    </div>
  );
}
