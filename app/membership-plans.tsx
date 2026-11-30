"use client";

import { useEffect, useState } from "react";
import { AccentCopy, Copy } from "@/app/copy-edit";
import { ActionLink, Button, PageHeader } from "@/app/page-primitives";
import { requestAccount } from "@/lib/account-gate";
import { useLocale, useLocalizedContent } from "@/lib/localized-content";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

const tiers = [
  { key: "free", name: "Free", price: "$0", copy: "Start a case, use DIY guides, and read the community." },
  { key: "member", name: "Member", price: "$9/mo", copy: "Persistent case history and full community participation. Future member discounts are planned and not yet available." },
  { key: "premium", name: "Premium", price: "$19/mo", copy: "Priority service context and paid expert-response opportunities. Future member discounts are planned and not yet available." },
];

export default function MembershipPlans({ management = false }: { management?: boolean }) {
  const t = useLocalizedContent(useLocale());
  const [tier, setTier] = useState("free");
  const [message, setMessage] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const db = createBrowserSupabaseClient();
    db.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: profile } = await db.from("profiles").select("membership_tier").eq("id", data.user.id).maybeSingle();
      setTier(profile?.membership_tier ?? "free");
    });
  }, []);

  async function requestMembership(path: string, body?: object) {
    if (checkingOut) return;
    if (!isSupabaseConfigured) return setMessage("Configure Supabase and Stripe to subscribe.");
    setCheckingOut(true);
    const db = createBrowserSupabaseClient();
    try {
      const { data } = await db.auth.getSession();
      if (!data.session) {
        setMessage("Create an account to choose a paid tier.");
        requestAccount("sign-up");
        return;
      }
      setMessage("Opening secure Stripe membership management...");
      const response = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}`, ...(body ? { "Idempotency-Key": crypto.randomUUID() } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      const result: { url?: string; error?: string; message?: string } = await response.json().catch(() => ({}));
      if (result.url) {
        window.location.assign(result.url);
        return;
      }
      setMessage(result.message || result.error || "Membership management could not be started.");
    } catch {
      setMessage("Membership management could not be started. Please try again.");
    } finally {
      setCheckingOut(false);
    }
  }

  return <main className="content-page wrap membership"><PageHeader className="content-head" eyebrow={management ? <Copy k="pricing.manage_eyebrow" fallback="Membership" /> : <Copy k="pricing.eyebrow" fallback="Membership plans" />} title={management ? <AccentCopy titleKey="pricing.manage_title" titleFallback="{{accent}} your membership." accentKey="pricing.manage_accent" accentFallback="Manage" /> : <AccentCopy titleKey="pricing.title" titleFallback="{{accent}} the help you need." accentKey="pricing.accent" accentFallback="Choose" />} intro={<Copy k="pricing.intro" fallback="Keep your issue history in one place, join the community, and get the support you need." />} actions={management ? <><ActionLink variant="secondary" href="/issues">{t("pricing.my_issues", "My issues")}</ActionLink>{tier !== "free" ? <><Button variant="secondary" disabled={checkingOut} onClick={() => requestMembership("/api/membership/portal")}>{t("pricing.manage_action", "Manage membership")}</Button><Button variant="secondary" disabled={checkingOut} onClick={() => { if (window.confirm(t("pricing.cancel_confirm", "Cancel at the end of the current billing period?"))) void requestMembership("/api/membership/cancel"); }}>{t("pricing.cancel_action", "Cancel membership")}</Button></> : null}</> : <ActionLink variant="secondary" href="/membership">{t("pricing.manage_action", "Manage membership")}</ActionLink>} /><p className="directory-status" role="status">{message}</p><section className="tier-grid">{tiers.map((item) => <article className={tier === item.key ? "tier-card active" : "tier-card"} key={item.key}><p className="eyebrow">{t(`pricing.tier_${item.key}_name`, item.name)}</p><h2>{item.price}</h2><p><Copy k={`pricing.tier_${item.key}_copy`} fallback={item.copy} /></p>{item.key === "free" ? <span>{tier === "free" ? t("pricing.current_baseline", "Current baseline") : t("pricing.included", "Included with every account")}</span> : <Button disabled={checkingOut || tier === item.key} onClick={() => requestMembership("/api/membership/checkout", { tier: item.key })}>{tier === item.key ? t("pricing.current_tier", "Current tier") : checkingOut ? t("pricing.opening_stripe", "Opening Stripe...") : `${t("pricing.choose", "Choose")} ${t(`pricing.tier_${item.key}_name`, item.name)}`}</Button>}</article>)}</section></main>;
}
