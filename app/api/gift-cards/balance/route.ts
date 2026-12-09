import { NextRequest, NextResponse } from "next/server";
import { bearerToken } from "@/lib/api-validation";
import { createAdminSupabaseClient } from "@/lib/supabase";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const token = bearerToken(request);
  if (!token) return NextResponse.json({ error: "Sign in to view gift credit." }, { status: 401 });

  const admin = createAdminSupabaseClient();
  const { data: userData, error: userError } = await admin.auth.getUser(token);
  if (userError || !userData.user) return NextResponse.json({ error: "Your session has expired." }, { status: 401 });

  const { data, error } = await admin
    .from("gift_cards")
    .select("remaining_cents")
    .eq("claimed_by", userData.user.id)
    .eq("offer", "store-credit")
    .gt("remaining_cents", 0)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load gift credit." }, { status: 500 });

  return NextResponse.json({ remainingCents: data?.remaining_cents ?? 0 }, { headers: { "cache-control": "no-store" } });
}
