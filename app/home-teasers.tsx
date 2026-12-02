"use client";

import Link from "@/app/locale-link";
import { Copy } from "@/app/copy-edit";
import { useEffect, useState } from "react";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

type GarageVehicle = { id: string; make: string; model: string; model_year: number };


type Upgrade = { slug: string; name: string; price_cents: number; is_featured: boolean };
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

const [userId, setUserId] = useState<string | null>(null);
const [garage, setGarage] = useState<GarageVehicle[]>([]);
const [viewedProductIds, setViewedProductIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const db = createBrowserSupabaseClient();
    // Load current user
    const { data: auth } = await db.auth.getUser();
    setUserId(auth.user?.id ?? null);
    // Load garage vehicles
    const { data: garageData } = await db.from("profile_vehicles").select("vehicle:vehicle_catalog(id,make,model,model_year)");
    setGarage((garageData ?? []) as unknown as GarageVehicle[]);
    // Load viewed product ids
    const { data: viewedData } = await db.from("view_events").select("product_id");
    setViewedProductIds(new Set((viewedData ?? []).map((row: any) => row.product_id)));

    void db.from("catalog_products").select("slug,name,price_cents,is_featured,category:catalog_categories(slug)").eq("active", true).limit(80).then(({ data }) => {
      const products = (data ?? []) as { slug: string; name: string; price_cents: number; is_featured: boolean; category: { slug: string } | { slug: string }[] | null }[];
      const upgradesOnly = products.filter((product) => {
        const category = Array.isArray(product.category) ? product.category[0] : product.category;
        return category?.slug !== "services";
      });
      // Filter by vehicle compatibility and viewed status if user is logged in
      const filteredUpgrades = upgradesOnly.filter((p) => {
        if (!userId) return true; // anonymous users get all
        // skip if already viewed
        if (viewedProductIds.has(p.slug)) return false;
        if (garage.length === 0) return true;
        // check if product compatible with any user vehicle
        return p.product_vehicle_compatibility.some((c: any) => garage.some(v => v.id === c.vehicle?.id));
      });
      // Featured first, then existing ranking.
      const ranked = [...filteredUpgrades].sort((a, b) => {
      });
      // Featured first, then existing ranking.
      const ranked = [...upgradesOnly].sort((a, b) => {
        if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
        const aRank = topSellerSlugs.indexOf(a.slug);
        const bRank = topSellerSlugs.indexOf(b.slug);
        return (aRank === -1 ? 99 : aRank) - (bRank === -1 ? 99 : bRank);
      });
      setUpgrades(ranked.slice(0, 3).map(({ slug, name, price_cents, is_featured }) => ({ slug, name, price_cents, is_featured })));
    });
    void db.from("resources").select("slug,title").eq("type", "video").eq("is_published", true).order("is_featured", { ascending: false }).order("published_at", { ascending: false }).limit(3).then(({ data }) => {
      setVideos((data ?? []) as Video[]);
    });
    void db.from("community_topics").select("slug,title,score").in("moderation_state", ["published", "locked"]).order("is_featured", { ascending: false }).order("score", { ascending: false }).order("last_activity_at", { ascending: false }).limit(3).then(({ data }) => {
      setTopics((data ?? []) as Topic[]);
    });
  }, []);

  if (!upgrades.length && !videos.length && !topics.length) return null;

  return <section className="home-teasers" aria-label="What is happening on Amped Up">
    <div className="wrap">
      <div className="home-teaser-grid">
        {upgrades.length > 0 && <article>
          <h3><Copy k="home.teasers_upgrades" fallback="Popular upgrades" /></h3>
          <ul>{upgrades.map((item) => <li key={item.slug}><Link href={`/catalog?view=upgrades&product=${encodeURIComponent(item.slug)}`}>{item.name}</Link>{!viewedProductIds.has(item.slug) && <span className="new-badge">New</span>}<span>{money(item.price_cents)}</span></li>)}</ul>
          <Link className="home-teaser-more" href="/catalog">See the catalog <span aria-hidden="true">→</span></Link>
        </article>}
        {videos.length > 0 && <article>
          <h3><Copy k="home.teasers_videos" fallback="New videos" /></h3>
          <ul>{videos.map((item) => <li key={item.slug}><Link href={`/library/${item.slug}`}>{item.title}</Link></li>)}</ul>
          <Link className="home-teaser-more" href="/tutorials">Watch tutorials <span aria-hidden="true">→</span></Link>
        </article>}
        {topics.length > 0 && <article>
          <h3><Copy k="home.teasers_topics" fallback="Active conversations" /></h3>
          <ul>{topics.map((item) => <li key={item.slug}><Link href={`/community/${item.slug}`}>{item.title}</Link><span>{item.score}</span></li>)}</ul>
          <Link className="home-teaser-more" href="/community">Join the forum <span aria-hidden="true">→</span></Link>
        </article>}
      </div>
    </div>
  </section>;
}
