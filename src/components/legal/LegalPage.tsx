import Breadcrumbs from "@/components/layout/Breadcrumbs";

export default function LegalPage({
  children,
  title,
  updated,
}: {
  children: React.ReactNode;
  title: string;
  updated: string;
}) {
  return (
    <section className="py-16 md:py-24">
      <div className="container-site max-w-3xl">
        <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: title }]} />
        <h1 className="font-heading text-3xl md:text-4xl text-foreground mt-6 mb-2">
          {title}
        </h1>
        <p className="text-sm text-muted-foreground mb-10">
          Última actualización: {updated}
        </p>
        <div className="flex flex-col gap-6 text-muted-foreground leading-relaxed [&_h2]:font-heading [&_h2]:text-xl [&_h2]:text-foreground [&_h2]:mt-4 [&_h2]:mb-1 [&_strong]:text-foreground [&_a]:text-primary [&_a]:hover:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:flex [&_ol]:flex-col [&_ol]:gap-1">
          {children}
        </div>
      </div>
    </section>
  );
}
