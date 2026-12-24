import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import TrafficDashboard from "./TrafficDashboard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Estadísticas | PanAvisos" };
export default async function StatisticsPage() {
  if (!(await requireOwner())) redirect("/admin");
  return <TrafficDashboard />;
}
