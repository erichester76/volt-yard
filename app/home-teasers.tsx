"use client";

import Link from "@/app/locale-link";
import { Copy } from "@/app/copy-edit";
import { useEffect, useState } from "react";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { rankTeasers, vehicleFit, type TeaserFit } from "@/lib/teaser-rank";

type Upgrade = { slug: string; name: string; price_cents: number; is_featured: boolean };
type Video = { slug: string; title: string };
type Topic = { slug: string; title: string; score: number };
type ViewEvent = { item_type: "product" | "resource" | "topic"; item_key: string };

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
    void (async () => {
      const { data: auth } = await db.auth.getUser();
      const garageIds = new Set<string>();
      const views: ViewEvent[] = [];
      if (auth.user) {
        const [garageResult, viewResult] = await Promise.all([
          db.from("profile_vehicles").select("vehicle_id").eq("owner_id", auth.user.id),
          db.from("profile_item_views").select("item_type,item_key").eq("user_id", auth.user.id).order("viewed_at", { ascending: false }).limit(50),
        ]);
        for (const row of garageResult.data ?? []) garageIds.add(row.vehicle_id);
        views.push(...((viewResult.data ?? []) as ViewEvent[]));
      }
      const viewed = (type: ViewEvent["item_type"]) => new Set(views.filter((view) => view.item_type === type).map((view) => view.item_key));
      const personalizeVehicle = garageIds.size > 0;

      const { data } = await db.from("catalog_products").select("slug,name,price_cents,is_featured,category:catalog_categories(slug),product_vehicle_compatibility(vehicle_id)").eq("active", true).limit(80);
      const products = (data ?? []) as { slug: string; name: string; price_cents: number; is_featured: boolean; category: { slug: string } | { slug: string }[] | null; product_vehicle_compatibility: { vehicle_id: string }[] | null }[];
      const upgradesOnly = products.filter((product) => {
        const category = Array.isArray(product.category) ? product.category[0] : product.category;
        return category?.slug !== "services";
      }).map((product) => ({
        ...product,
        key: product.slug,
        featured: product.is_featured,
        fit: vehicleFit((product.product_vehicle_compatibility ?? []).map((row) => row.vehicle_id), garageIds) as TeaserFit,
        rank: topSellerSlugs.indexOf(product.slug) === -1 ? 99 : topSellerSlugs.indexOf(product.slug),
      }));
      setUpgrades(rankTeasers(upgradesOnly, { personalizeVehicle, viewed: viewed("product") }).slice(0, 3).map(({ slug, name, price_cents, is_featured }) => ({ slug, name, price_cents, is_featured })));

      const { data: videoRows } = await db.from("resources").select("slug,title,is_featured,published_at").eq("type", "video").eq("is_published", true).order("published_at", { ascending: false }).limit(24);
      const videosRanked = ((videoRows ?? []) as { slug: string; title: string; is_featured: boolean; published_at: string | null }[]).map((video) => ({
        ...video,
        key: video.slug,
        featured: video.is_featured,
        fit: "universal" as const,
        rank: video.published_at ? -Date.parse(video.published_at) : 0,
      }));
      setVideos(rankTeasers(videosRanked, { personalizeVehicle: false, viewed: viewed("resource") }).slice(0, 3).map(({ slug, title }) => ({ slug, title })));

      const { data: topicRows } = await db.from("community_topics").select("slug,title,score,is_featured,last_activity_at").in("moderation_state", ["published", "locked"]).limit(24);
      const topicsRanked = ((topicRows ?? []) as { slug: string; title: string; score: number; is_featured: boolean; last_activity_at: string | null }[]).map((topic) => ({
        ...topic,
        key: topic.slug,
        featured: topic.is_featured,
        fit: "universal" as const,
        rank: -topic.score * 1_000_000_000_000 - (topic.last_activity_at ? Date.parse(topic.last_activity_at) : 0),
      }));
      setTopics(rankTeasers(topicsRanked, { personalizeVehicle: false, viewed: viewed("topic") }).slice(0, 3).map(({ slug, title, score }) => ({ slug, title, score })));
    })();
  }, []);

  if (!upgrades.length && !videos.length && !topics.length) return null;

  return <section className="home-teasers" aria-label="What is happening on Amped Up">
    <div className="wrap">
      <div className="home-teaser-grid">
        {upgrades.length > 0 && <article>
          <h3><Copy k="home.teasers_upgrades" fallback="Popular upgrades" /></h3>
          <ul>{upgrades.map((item) => <li key={item.slug}><Link href={`/catalog?view=upgrades&product=${encodeURIComponent(item.slug)}`}>{item.name}</Link><span>{money(item.price_cents)}</span></li>)}</ul>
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
