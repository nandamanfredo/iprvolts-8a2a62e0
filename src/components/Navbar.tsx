import { Link } from "@tanstack/react-router";
import { ThemeToggle } from "./ThemeToggle";

const links = [
  { href: "#ministries", label: "Ministries" },
  { href: "#features", label: "Features" },
  { href: "#testimonials", label: "Testimonials" },
];

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full">
      <div className="mx-auto mt-4 flex max-w-6xl items-center justify-between rounded-full border border-border/60 glass-card px-4 py-2 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft">
            <span className="font-display text-sm font-bold text-gold">14</span>
          </div>
          <div className="leading-tight">
            <div className="font-display text-sm font-semibold">IPR Volunteers</div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">14ª Igreja Presbiteriana</div>
          </div>
        </Link>
        <nav className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button className="hidden rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-soft transition-transform hover:scale-105 sm:inline-block">
            Get Started
          </button>
        </div>
      </div>
    </header>
  );
}
