import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { AdminDashboard } from "@/components/dashboard/AdminDashboard";
import { LeaderDashboard } from "@/components/dashboard/LeaderDashboard";
import { VolunteerDashboard } from "@/components/dashboard/VolunteerDashboard";

export const Route = createFileRoute("/dashboard/")({
  component: DashboardHome,
});

function DashboardHome() {
  const { role } = useAuth();
  if (role === "admin") return <AdminDashboard />;
  if (role === "lider") return <LeaderDashboard />;
  return <VolunteerDashboard />;
}
