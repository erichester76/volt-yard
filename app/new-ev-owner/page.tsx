import Link from "@/app/locale-link";
import { Copy } from "@/app/copy-edit";

const paths = [
  ["owner.path_resources_title", "Owner resources", "owner.path_resources_copy", "Start with the tutorials, journal notes, and product updates that are already published.", "owner.path_resources_action", "Browse resources", "/resources"],
  ["owner.path_community_title", "Owner conversations", "owner.path_community_copy", "Read what other owners already figured out, or ask a focused question when you are ready.", "owner.path_community_action", "Visit the community", "/community"],
  ["owner.path_services_title", "Services", "owner.path_services_copy", "See the services listed in the catalog. Availability depends on the vehicle, the area, and the partner.", "owner.path_services_action", "Browse services", "/catalog?view=services"],
  ["owner.path_upgrades_title", "Upgrades", "owner.path_upgrades_copy", "Compare upgrades that are in the catalog now, including ones you can add without an account.", "owner.path_upgrades_action", "Browse upgrades", "/catalog?view=upgrades"],
] as const;

export default function NewEvOwnerPage() {
  return <main className="purchase-research-page">
    <section className="hero purchase-research-hero"><div className="wrap">
      <p className="eyebrow"><Copy k="owner.eyebrow" fallback="New EV owner" /></p>
      <h1 className="heading-primary"><Copy k="owner.title" fallback="You have the car. Start with what is already here." /></h1>
      <p className="intro"><Copy k="owner.intro" fallback="Amped Up Network is a place for better answers, practical guides, and specialists who work on these cars. This page points at the resources, community, services, and catalog that exist today." /></p>
    </div></section>
    <section className="purchase-research-paths"><div className="wrap">
      <div className="home-section-heading"><h2><Copy k="owner.heading" fallback="Four places to begin." /></h2><p><Copy k="owner.heading_intro" fallback="Vehicle reviews, scheduling, automatic matching, and inspection booking are not available yet." /></p></div>
      <div className="purchase-research-grid">{paths.map(([titleKey, title, copyKey, copy, actionKey, action, href]) => <article key={href}><h3><Copy k={titleKey} fallback={title} /></h3><p><Copy k={copyKey} fallback={copy} /></p><Link href={href}><Copy k={actionKey} fallback={action} /> <span aria-hidden="true">→</span></Link></article>)}</div>
    </div></section>
    <section className="purchase-research-close"><div className="wrap"><h2><Copy k="owner.close_title" fallback="Take the next step that exists." /></h2><p><Copy k="owner.close_intro" fallback="Nothing here books a visit or assigns a shop. When you want a person, start from the services that are listed." /></p><Link className="inline-cta" href="/catalog?view=services"><Copy k="owner.close_action" fallback="Browse services" /></Link></div></section>
  </main>;
}
