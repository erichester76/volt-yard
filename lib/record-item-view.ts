import { createBrowserSupabaseClient } from "@/lib/supabase";

type BrowserDb = ReturnType<typeof createBrowserSupabaseClient>;
export type ViewedItemType = "product" | "resource" | "topic";

export async function recordItemView(db: BrowserDb, itemType: ViewedItemType, itemKey: string) {
  if (!itemKey || itemKey.length > 180) return;
  const { data } = await db.auth.getUser();
  if (!data.user) return;
  await db.from("profile_item_views").upsert(
    { user_id: data.user.id, item_type: itemType, item_key: itemKey, viewed_at: new Date().toISOString() },
    { onConflict: "user_id,item_type,item_key" },
  );
}
