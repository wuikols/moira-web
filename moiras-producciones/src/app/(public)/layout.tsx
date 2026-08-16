import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ScrollNav from "@/components/layout/ScrollNav";
import VisitorTracker from "@/components/VisitorTracker";
import { getConfiguracionSitio } from "@/lib/config-sitio";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const config = await getConfiguracionSitio();

  return (
    <>
      <VisitorTracker />
      <Header telefono={config?.telefono} />
      <main className="flex-1 pt-16 md:pt-[72px]">{children}</main>
      <Footer />
      <ScrollNav />
    </>
  );
}
