import Link from "@/app/locale-link";
import { Copy } from "@/app/copy-edit";

const paths = [
  ["research.path_1_title", "Owner perspectives", "research.path_1_copy", "Compare real ownership experience, charging routines, and the trade-offs people discover after the purchase.", "research.path_1_action", "Explore the community", "/community"],
  ["research.path_2_title", "Practical guides", "research.path_2_copy", "Build a better question list with plain-language articles and tutorials for everyday EV ownership.", "research.path_2_action", "Read guides and tutorials", "/journal"],
  ["research.path_3_title", "Pre-purchase inspection", "research.path_3_copy", "If an inspection service is available for your vehicle and area, start with the service catalog before you buy.", "research.path_3_action", "Explore inspection services", "/catalog?view=services"],
  ["research.path_4_title", "New-owner essentials", "research.path_4_copy", "See available products and packages that can help make your first months of ownership easier.", "research.path_4_action", "Explore owner essentials", "/catalog?view=upgrades"],
] as const;

export default function EvPurchaseResearchPage() {
  return <main className="purchase-research-page">
    <section className="hero purchase-research-hero"><div className="wrap">
      <p className="eyebrow"><Copy k="research.eyebrow" fallback="Before you buy" /></p>
      <h1 className="heading-primary"><Copy k="research.title" fallback="Research the ownership experience, not just the spec sheet." /></h1>
      <p className="intro"><Copy k="research.intro" fallback="Learn what owners wish they had known, build better questions, and decide which next step makes sense for the EV you are considering." /></p>
    </div></section>
    <section className="purchase-research-paths"><div className="wrap">
      <div className="home-section-heading"><h2><Copy k="research.heading" fallback="Get closer to the real decision." /></h2><p><Copy k="research.heading_intro" fallback="Vehicle reviews are not part of Amped Up yet. Until they are, start with owner conversations, practical resources, and the services or essentials that are actually available." /></p></div>
      <div className="purchase-research-grid">{paths.map(([titleKey, title, copyKey, copy, actionKey, action, href]) => <article key={href}><h3><Copy k={titleKey} fallback={title} /></h3><p><Copy k={copyKey} fallback={copy} /></p><Link href={href}><Copy k={actionKey} fallback={action} /> <span aria-hidden="true">→</span></Link></article>)}</div>
    </div></section>
    <section className="purchase-research-close"><div className="wrap"><h2><Copy k="research.close_title" fallback="A confident purchase starts with better context." /></h2><p><Copy k="research.close_intro" fallback="Availability, compatibility, and next steps vary by vehicle, area, and partner. We will keep building the research tools that help you make the call." /></p><Link className="inline-cta" href="/community"><Copy k="research.close_action" fallback="Ask owners a question" /></Link></div></section>
  </main>;
}
