import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { Ministries } from "@/components/landing/Ministries";
import { Features } from "@/components/landing/Features";
import { DashboardPreview } from "@/components/landing/Dashboard";
import { Testimonials } from "@/components/landing/Testimonials";
import { CTA, Footer } from "@/components/landing/CTA";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "14ª IPR Volunteers — Cuidamos de pessoas" },
      { name: "description", content: "Plataforma da 14ª Igreja Presbiteriana Renovada para gestão de voluntários: escalas automáticas, WhatsApp, ministérios e cuidado pastoral." },
      { property: "og:title", content: "14ª IPR Volunteers" },
      { property: "og:description", content: "Mais do que escalar voluntários, cuidamos de pessoas." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <Hero />
        <Ministries />
        <Features />
        <DashboardPreview />
        <Testimonials />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
