"use client";

import Link from "@/app/locale-link";
import { Copy } from "@/app/copy-edit";
import { useEffect, useState } from "react";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

type Upgrade = { slug: string; name: string; price_cents: number };
type Video = { slug: string; title: string };
type Topic = { slug: string; title: string; score: number };

const topSellerSlugs = [
  "evoffer-model-3-electric-tailgate",
  "evoffer-model-y-electric-frunk",
  "evoffer-model-3-electric-frunk",
  "evoffer-model-3-y-hdmi-interface",
  "evoffer-model-3-y-ludicrous-style-sport-seats",
  "ohmmu-b19-lithium-model-3",
];

const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export function HomeTeasers() {
  const [upgrades, setUpgrades] = useState<Upgrade[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const db = createBrowserSupabaseClient();
    void db.from("catalog_products").select("slug,name,price_cents,category:catalog_categories(slug)").eq("active", true).limit(80).then(({ data }) => {
      const products = (data ?? []) as { slug: string; name: string; price_cents: number; category: { slug: string } | { slug: string }[] | null }[];
      const upgradesOnly = products.filter((product) => {
        const category = Array.isArray(product.category) ? product.category[0] : product.category;
        return category?.slug !== "services";
      });
      const ranked = [...upgradesOnly].sort((a, b) => {
        const aRank = topSellerSlugs.indexOf(a.slug);
        const bRank = topSellerSlugs.indexOf(b.slug);
        return (aRank === -1 ? 99 : aRank) - (bRank === -1 ? 99 : bRank);
      });
      setUpgrades(ranked.slice(0, 3).map(({ slug, name, price_cents }) => ({ slug, name, price_cents })));
    });
    void db.from("resources").select("slug,title").eq("type", "video").eq("is_published", true).order("published_at", { ascending: false }).limit(3).then(({ data }) => {
      setVideos((data ?? []) as Video[]);
    });
    void db.from("community_topics").select("slug,title,score").in("moderation_state", ["published", "locked"]).order("score", { ascending: false }).order("last_activity_at", { ascending: false }).limit(3).then(({ data }) => {
      setTopics((data ?? []) as Topic[]);
    });
  }, []);

  if (!upgrades.length && !videos.length && !topics.length) return null;

  return <section className="home-teasers" aria-label="What is happening on Amped Up">
    <div className="wrap">
      <div className="home-section-heading home-pathways-heading">
        <h2><Copy k="home.teasers_title" fallback="See what is already here." /></h2>
        <p><Copy k="home.teasers_intro" fallback="A short look at upgrades, new videos, and the conversations owners are in." /></p>
      </div>
      <div className="home-teaser-grid">
        {upgrades.length > 0 && <article>
          <p className="eyebrow">Upgrades</p>
          <h3><Copy k="home.teasers_upgrades" fallback="Popular upgrades" /></h3>
          <ul>{upgrades.map((item) => <li key={item.slug}><Link href={`/upgrades?product=${encodeURIComponent(item.slug)}`}>{item.name}</Link><span>{money(item.price_cents)}</span></li>)}</ul>
          <Link href="/upgrades">See the catalog <span aria-hidden="true">→</span></Link>
        </article>}
        {videos.length > 0 && <article>
          <p className="eyebrow">Learn</p>
          <h3><Copy k="home.teasers_videos" fallback="New videos" /></h3>
          <ul>{videos.map((item) => <li key={item.slug}><Link href={`/library/${item.slug}`}>{item.title}</Link></li>)}</ul>
          <Link href="/tutorials">Watch tutorials <span aria-hidden="true">→</span></Link>
        </article>}
        {topics.length > 0 && <article>
          <p className="eyebrow">Community</p>
          <h3><Copy k="home.teasers_topics" fallback="Active conversations" /></h3>
          <ul>{topics.map((item) => <li key={item.slug}><Link href={`/community/${item.slug}`}>{item.title}</Link><span>{item.score}</span></li>)}</ul>
          <Link href="/community">Join the forum <span aria-hidden="true">→</span></Link>
        </article>}
      </div>
    </div>
  </section>;
}
