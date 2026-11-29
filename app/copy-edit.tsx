"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { LocalizedHeadingAccent } from "@/app/heading-accent";
import { useLocale, useLocalizedContent } from "@/lib/localized-content";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

type EditApi = {
  editing: boolean;
  overrides: Record<string, string>;
  save: (key: string, value: string) => Promise<void>;
  message: string;
};

const CopyEditContext = createContext<EditApi>({
  editing: false,
  overrides: {},
  save: async () => {},
  message: "",
});

export function CopyEditProvider({ editing, children }: { editing: boolean; children: ReactNode }) {
  const locale = useLocale();
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  async function save(key: string, value: string) {
    const text = value.replace(/\s+/g, " ").trim();
    if (!text || text.length > 10000) return setMessage("Copy must be 1 to 10000 characters.");
    if (!isSupabaseConfigured) return setMessage("Supabase is not configured.");
    const { error } = await createBrowserSupabaseClient().from("localized_content").upsert({
      content_key: key,
      locale,
      value: text,
      is_published: true,
    }, { onConflict: "content_key,locale" });
    if (error) return setMessage(error.message);
    setOverrides((current) => ({ ...current, [key]: text }));
    setMessage(`Saved ${key}.`);
  }

  return <CopyEditContext.Provider value={{ editing, overrides, save, message }}>
    {children}
    {editing && message && <p className="copy-edit-status" role="status">{message}</p>}
  </CopyEditContext.Provider>;
}

export function useCopyEditing() {
  return useContext(CopyEditContext).editing;
}

export function Copy({ k, fallback }: { k: string; fallback: string }) {
  const locale = useLocale();
  const t = useLocalizedContent(locale);
  const { editing, overrides, save } = useContext(CopyEditContext);
  const [open, setOpen] = useState(false);
  const value = overrides[k] ?? t(k, fallback);
  if (!editing) return <>{value}</>;
  if (!open) return <span className="copy-edit" role="button" tabIndex={0} onClick={() => setOpen(true)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") setOpen(true); }}>{value}</span>;
  return <textarea className="copy-edit-field" defaultValue={value} autoFocus aria-label={`Edit ${k}`} onBlur={(event) => { setOpen(false); void save(k, event.currentTarget.value); }} />;
}

export function AccentCopy({ titleKey, titleFallback, accentKey, accentFallback }: { titleKey: string; titleFallback: string; accentKey: string; accentFallback: string }) {
  const locale = useLocale();
  const t = useLocalizedContent(locale);
  const { editing, overrides, save } = useContext(CopyEditContext);
  const title = overrides[titleKey] ?? t(titleKey, titleFallback);
  const accent = overrides[accentKey] ?? t(accentKey, accentFallback);
  const [open, setOpen] = useState<"title" | "accent" | null>(null);
  if (!editing) return <LocalizedHeadingAccent text={title} accent={accent} />;
  const [before, after = ""] = title.split("{{accent}}");
  return <>
    {open === "title" ? <textarea className="copy-edit-field" defaultValue={before} autoFocus aria-label={`Edit ${titleKey}`} onBlur={(event) => { setOpen(null); void save(titleKey, `${event.currentTarget.value.trim()}{{accent}}${after}`); }} /> : <span className="copy-edit" role="button" tabIndex={0} onClick={() => setOpen("title")}>{before}</span>}
    {open === "accent" ? <textarea className="copy-edit-field" defaultValue={accent} autoFocus aria-label={`Edit ${accentKey}`} onBlur={(event) => { setOpen(null); void save(accentKey, event.currentTarget.value); }} /> : <span className="heading-accent heading-accent-italic copy-edit" role="button" tabIndex={0} onClick={() => setOpen("accent")}>{accent}</span>}
    {after}
  </>;
}
