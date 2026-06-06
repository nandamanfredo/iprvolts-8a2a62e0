import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { Ministries } from "@/components/Ministries";
import { Features, AnalyticsPreview } from "@/components/Features";
import { Testimonials } from "@/components/Testimonials";
import { CTA, Footer } from "@/components/CTA";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "14ª IPR Volunteers — Care for People, Organize Ministry" },
      { name: "description", content: "Volunteer management platform for the 14ª Igreja Presbiteriana Renovada — scheduling, communication, worship, and care in one place." },
      { property: "og:title", content: "14ª IPR Volunteers" },
      { property: "og:description", content: "Manage church ministries, schedules, communication, and volunteer engagement from one place." },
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
        <AnalyticsPreview />
        <Testimonials />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
