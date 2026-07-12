import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PersonalFreelanceForm from "@/components/admin/PersonalFreelanceForm";

export const metadata: Metadata = { title: "Nuevo freelancer | Admin" };

export default function NuevoPersonalPage() {
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin/personal"
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-bold text-foreground">Nuevo freelancer</h1>
      </div>

      <PersonalFreelanceForm />
    </div>
  );
}
