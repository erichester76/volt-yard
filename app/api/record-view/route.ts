// app/api/record-view/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ ok: false }, { status: 400 });
  const { productId } = body as { productId?: string };
  if (!productId) return NextResponse.json({ ok: false }, { status: 400 });

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("view_events")
    .insert({ product_id: productId });
  return NextResponse.json({ ok: !error });
}
