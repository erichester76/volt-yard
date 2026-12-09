"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminNavigation } from "@/app/portal-navigation";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

type Resource = {
  id: string;
  slug: string;
  type: string;
  title: string;
  is_published: boolean;
  is_featured: boolean;
  published_at: string | null;
};

export default function AdminResourcesPage() {
  const router = useRouter();
  const [db] = useState(() => (isSupabaseConfigured ? createBrowserSupabaseClient() : null));
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [resources, setResources] = useState<Resource[]>([]);

  const load = useCallback(async () => {
    if (!db) return;
    const { data, error } = await db
      .from("resources")
      .select("id,slug,type,title,is_published,is_featured,published_at")
      .order("is_featured", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(200);
    if (error) return setMessage(error.message);
    setResources((data ?? []) as Resource[]);
  }, [db]);

  useEffect(() => {
    if (!db) return;
    void db.auth.getUser().then(async ({ data }) => {
      if (!data.user) return router.replace("/");
      const { data: profile } = await db.from("profiles").select("is_admin").eq("id", data.user.id).maybeSingle();
      if (!profile?.is_admin) return router.replace("/portal");
      setReady(true);
      void load();
    });
  }, [db, load, router]);

  async function setFeatured(id: string, is_featured: boolean) {
    if (!db) return;
    const { error } = await db.from("resources").update({ is_featured }).eq("id", id);
    setMessage(error ? error.message : "Featured preference updated.");
    if (!error) void load();
  }

  if (!isSupabaseConfigured) return <main className="portal">Supabase is not configured.</main>;
  if (!ready) return <main className="portal">Checking administrator access...</main>;

  return (
    <main className="portal">
      <section className="portal-head">
        <p className="eyebrow">Guides administration</p>
        <h1>Feature a guide.</h1>
        <p>Featured tutorials lead the home teaser. Publishing still happens with the existing resource records.</p>
      </section>
      <AdminNavigation />
      {message && <p className="form-message">{message}</p>}
      <section className="moderation-list">
        <h2>Guides and tutorials</h2>
        {resources.map((resource) => (
          <article key={resource.id}>
            <div className="moderation-meta">
              <span>{resource.type}</span>
              <small>{resource.is_published ? "Published" : "Unpublished"}{resource.is_featured ? " · Featured" : ""}</small>
            </div>
            <h3>{resource.title}</h3>
            <small>/{resource.slug}</small>
            <div className="moderation-actions">
              <button type="button" onClick={() => void setFeatured(resource.id, !resource.is_featured)}>
                {resource.is_featured ? "Unfeature" : "Feature"}
              </button>
            </div>
          </article>
        ))}
        {!resources.length && <p>No guides are available to feature.</p>}
      </section>
    </main>
  );
}
