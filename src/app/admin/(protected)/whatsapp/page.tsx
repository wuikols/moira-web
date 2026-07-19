import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";

export const metadata: Metadata = { title: "WhatsApp | Admin" };

export default function WhatsappPage() {
  return (
    <div className="h-full flex items-center justify-center text-center text-muted-foreground">
      <div>
        <MessageCircle className="h-10 w-10 mx-auto mb-3" />
        <p>Seleccioná una conversación de la lista.</p>
      </div>
    </div>
  );
}
