import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request) {
  if (!(await requireOwner())) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  const requested = Number(new URL(request.url).searchParams.get("days") || 7);
  const days = [1,7,30,90].includes(requested) ? requested : 7;
  const { data, error } = await getSupabaseAdmin().rpc("panavisos_traffic_summary", { p_days: days });
  if (error) return NextResponse.json({ error: "No se pudieron consultar las estadísticas." }, { status: 500 });
  return NextResponse.json(data, { headers: { "Cache-Control": "private, no-store" } });
}
