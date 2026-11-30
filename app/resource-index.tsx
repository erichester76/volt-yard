"use client";

import Link from "@/app/locale-link";
import { Copy } from "@/app/copy-edit";
import { useEffect, useState } from "react";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { useLocale, useLocalizedContent } from "@/lib/localized-content";
import { PageHeader } from "@/app/page-primitives";

type Resource = { id: string; slug: string; title: string; summary: string; published_at: string | null; type: string };
const labels: Record<string, string> = { article: "Journal", video: "Video tutorial", release_note: "Release note" };
const labelKeys: Record<string, string> = { article: "resources.label_article", video: "resources.label_video", release_note: "resources.label_release_note" };

export default function ResourceIndex({ type, eyebrow, title, intro }: { type: "article" | "video" | "release_note"; eyebrow: string; title: string; intro: string }) {
  const t = useLocalizedContent(useLocale());
  const [items, setItems] = useState<Resource[]>([]);
  const [status, setStatus] = useState("Loading published resources...");
  useEffect(() => {
    if (!isSupabaseConfigured) return setStatus("Resources are not configured.");
    createBrowserSupabaseClient().from("resources").select("id,slug,title,summary,published_at,type").eq("type", type).eq("is_published", true).order("published_at", { ascending: false }).then(({ data, error }) => {
      if (error) return setStatus("Resources could not be loaded.");
      setItems((data ?? []) as Resource[]); setStatus("");
    });
  }, [type]);
  return <main className="content-page wrap"><PageHeader className="content-head" eyebrow={<Copy k={`resources.${type}.eyebrow`} fallback={eyebrow} />} title={<Copy k={`resources.${type}.title`} fallback={title} />} intro={<Copy k={`resources.${type}.intro`} fallback={intro} />} /><p className="directory-status">{status}</p><section className="resource-grid">{items.map((item) => <article className="resource-card" key={item.id}><p className="eyebrow">{t(labelKeys[item.type] ?? "resources.label_other", labels[item.type] ?? "Resource")} · {item.published_at ? new Date(item.published_at).toLocaleDateString() : t("resources.new", "New")}</p><h2>{item.title}</h2><p>{item.summary}</p><Link href={`/library/${item.slug}`}>{t("resources.read_more", "Read more")} <span>→</span></Link></article>)}</section>{!status && !items.length && <p className="empty-copy"><Copy k="resources.empty" fallback="Nothing published here yet." /></p>}</main>;
}
