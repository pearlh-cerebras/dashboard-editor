import { NextResponse } from "next/server";
import { dashboards } from "@/lib/dashboards";

export async function GET() {
  return NextResponse.json(
    dashboards.map(({ id, name, description }) => ({ id, name, description }))
  );
}
