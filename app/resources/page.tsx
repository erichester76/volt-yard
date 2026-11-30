import Link from "@/app/locale-link";
import { Copy } from "@/app/copy-edit";

export default function ResourcesPage() {
  return <main className="content-page wrap">
    <header className="page-header content-head">
      <div>
        <p className="eyebrow"><Copy k="resources.hub.eyebrow" fallback="Learn" /></p>
        <h1><Copy k="resources.hub.title" fallback="Owner resources." /></h1>
        <p className="page-header-intro"><Copy k="resources.hub.intro" fallback="Tutorials, plain-language notes, and product updates in one place." /></p>
      </div>
    </header>
    <section className="resource-grid">
      <article className="resource-card">
        <p className="eyebrow"><Copy k="resources.hub.tutorials_eyebrow" fallback="Watch" /></p>
        <h2><Copy k="resources.hub.tutorials_title" fallback="Video tutorials" /></h2>
        <p><Copy k="resources.hub.tutorials_copy" fallback="Short video tutorials for safe checks, better questions, and smoother shop visits." /></p>
        <Link href="/tutorials"><Copy k="resources.hub.tutorials_action" fallback="Watch tutorials" /> <span aria-hidden="true">→</span></Link>
      </article>
      <article className="resource-card">
        <p className="eyebrow"><Copy k="resources.hub.journal_eyebrow" fallback="Read" /></p>
        <h2><Copy k="resources.hub.journal_title" fallback="Owner journal" /></h2>
        <p><Copy k="resources.hub.journal_copy" fallback="Plain-language EV ownership notes from the Amped Up Network." /></p>
        <Link href="/journal"><Copy k="resources.hub.journal_action" fallback="Read the journal" /> <span aria-hidden="true">→</span></Link>
      </article>
      <article className="resource-card">
        <p className="eyebrow"><Copy k="resources.hub.notes_eyebrow" fallback="Follow" /></p>
        <h2><Copy k="resources.hub.notes_title" fallback="Product notes" /></h2>
        <p><Copy k="resources.hub.notes_copy" fallback="Small, useful improvements to how owners, shops, and services connect." /></p>
        <Link href="/release-notes"><Copy k="resources.hub.notes_action" fallback="Read release notes" /> <span aria-hidden="true">→</span></Link>
      </article>
      <article className="resource-card">
        <p className="eyebrow"><Copy k="resources.hub.research_eyebrow" fallback="Before you buy" /></p>
        <h2><Copy k="resources.hub.research_title" fallback="Researching a purchase" /></h2>
        <p><Copy k="resources.hub.research_copy" fallback="Owner perspectives and practical guides for the EV you are considering." /></p>
        <Link href="/ev-purchase-research"><Copy k="resources.hub.research_action" fallback="Explore purchase research" /> <span aria-hidden="true">→</span></Link>
      </article>
    </section>
  </main>;
}
