import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ScrollNav from "@/components/layout/ScrollNav";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <main className="flex-1 pt-16 md:pt-[72px]">{children}</main>
      <Footer />
      <ScrollNav />
    </>
  );
}
