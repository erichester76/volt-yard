"use client";

import { HomeTeasers } from "@/app/home-teasers";
import Link from "@/app/locale-link";
import { AccentCopy, Copy, useCopyEditing } from "@/app/copy-edit";
import { useLocale, useLocalizedContent } from "@/lib/localized-content";

const pathways = [
  ["home.path_gift", "I'm looking for a gift for my EV owner", "home.path_gift_intro", "Give 90 days of Amped Up Network, plus credit they can spend on a service or upgrade.", "Gift the network", "/black-friday#gift-form"],
  ["home.path_purchase", "I'm researching an EV purchase", "home.path_purchase_intro", "Compare real ownership experience, charging realities, practical costs, and the questions worth asking before you buy.", "Explore owner perspectives", "/ev-purchase-research"],
  ["home.path_new_owner", "I'm a new EV owner", "home.path_new_owner_intro", "Start with charging, maintenance, local support, and the practical habits that make EV ownership easier.", "Start with the essentials", "/new-ev-owner"],
  ["home.path_issue", "Solve a current problem", "home.path_issue_intro", "Tell us what is happening. We organize the details, surface relevant answers, and help you choose a next step.", "Start a guided issue", "/issues"],
  ["home.path_maintenance", "Be proactive with maintenance", "home.path_maintenance_intro", "Use training and checklists to build a practical plan, then carry it into a service visit when needed.", "Explore maintenance services", "/catalog?view=services"],
  ["home.path_catalog", "Enhance your ride", "home.path_catalog_intro", "Compare community favorites and compatible options before you buy or book, with your vehicle context close at hand.", "Explore community favorites", "/catalog?view=upgrades"],
  ["home.path_community", "Compare notes with owners", "home.path_community_intro", "Ask focused questions, learn from real ownership experience, and save what helps for next time.", "Browse or ask the community", "/community"],
] as const;

export default function Home() {
  const locale = useLocale();
  const t = useLocalizedContent(locale);
  const editing = useCopyEditing();

  return (
    <main className="community-home">
      <section className="hero community-home-hero">
        <div className="wrap">
          <div className="hero-lead">
            <div>
              <h1 className="heading-primary hero-action-heading hero-action-heading-primary"><AccentCopy titleKey="home.title" titleFallback="Everything EV, in one place. {{accent}}" accentKey="home.title_accent" accentFallback="Finally." /></h1>
              <p className="intro"><Copy k="home.intro" fallback="Amped Up Network is a focused home for EV owners to find real answers, capable local help, community knowledge, and practical next steps." /></p>
            </div>
            {editing ? <div className="hero-gift-note" aria-label="Gift the network">
              <span className="eyebrow"><Copy k="home.gift_eyebrow" fallback="Black Friday" /></span>
              <strong><Copy k="home.gift_title" fallback="Gift the network" /></strong>
              <span><Copy k="home.gift_body" fallback="90 days of membership, plus credit for a service or upgrade." /></span>
            </div> : <Link className="hero-gift-note" href="/black-friday#gift-form">
              <span className="eyebrow"><Copy k="home.gift_eyebrow" fallback="Black Friday" /></span>
              <strong><Copy k="home.gift_title" fallback="Gift the network" /></strong>
              <span><Copy k="home.gift_body" fallback="90 days of membership, plus credit for a service or upgrade." /></span>
            </Link>}
          </div>
          <div className="hero-support-path" aria-label={t("home.journey_title", "More than a directory. More than a store. More than a forum.")}>
            <p><Copy k="home.journey_title" fallback="More than a directory. More than a store. More than a forum." /></p>
            <ol>
              <li><b>01</b><span><Copy k="home.journey_guided" fallback="Find EV-capable mechanics, alignment shops, electricians, and aftermarket specialists that are hard to discover elsewhere." /></span></li>
              <li><b>02</b><span><Copy k="home.journey_community" fallback="Get focused recommendations, training, products, and services instead of piecing together social media and web searches." /></span></li>
              <li><b>03</b><span><Copy k="home.journey_expert" fallback="Ask a community built for EV ownership, where owners and experts share practical knowledge." /></span></li>
              <li><b>04</b><span><Copy k="home.journey_service" fallback="Carry your vehicle, problem, purchase, and post history forward so every next step starts with context." /></span></li>
            </ol>
          </div>
          <a className="hero-scroll-cue" href="#owner-journeys" aria-label="Explore owner journeys">
            <svg viewBox="0 0 44 30" aria-hidden="true">
              <path className="hero-scroll-chevron-orange" d="M2 2l20 7 20-7" />
              <path className="hero-scroll-chevron-gold" d="M2 11l20 7 20-7" />
              <path className="hero-scroll-chevron-yellow" d="M2 20l20 7 20-7" />
            </svg>
          </a>
        </div>
      </section>
      <HomeTeasers />
      <section className="home-pathways" id="owner-journeys"><div className="wrap">
        <div className="home-section-heading home-pathways-heading"><h2><Copy k="home.paths_title" fallback="Tell us where to start. We'll keep notes and guide you through next steps." /></h2><p><Copy k="home.paths_intro" fallback="Every journey connects your vehicle, questions, and progress to the next useful resource." /></p></div>
        <div className="home-pathway-grid">{pathways.map(([titleKey, title, introKey, intro, action, href]) => <article key={href}><h3><Copy k={titleKey} fallback={title} /></h3><p><Copy k={introKey} fallback={intro} /></p><Link href={href}><Copy k={`${titleKey}_action`} fallback={action} /> <span aria-hidden="true">→</span></Link></article>)}</div>
      </div></section>
      <section className="home-partner-invitation"><div className="wrap">
        <p className="eyebrow"><Copy k="home.partner_eyebrow" fallback="Interested partners" /></p>
        <div className="home-partner-invitation-content">
          <h2><Copy k="home.partner_title" fallback="EV mechanic? Sparky? Wrap artist? Tint master?" /></h2>
          <div><p><Copy k="home.partner_intro" fallback="Want to join in on the fun? Sign up to be a network member today." /></p><Link className="inline-cta" href="/partnership"><Copy k="home.partner_action" fallback="Become a network member" /></Link></div>
        </div>
      </div></section>
    </main>
  );
}
