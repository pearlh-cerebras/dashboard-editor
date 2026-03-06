import { NextRequest, NextResponse } from "next/server";
import { getDashboard } from "@/lib/dashboards";
import { getRepoFiles } from "@/lib/github";

export async function GET(req: NextRequest) {
  const dashboardId = req.nextUrl.searchParams.get("dashboard");
  if (!dashboardId) {
    return NextResponse.json({ error: "Missing dashboard param" }, { status: 400 });
  }

  const config = getDashboard(dashboardId);
  if (!config) {
    return NextResponse.json({ error: "Dashboard not found" }, { status: 404 });
  }

  const files = await getRepoFiles(config.repo, config.branch, config.path);
  return NextResponse.json({ files });
}
