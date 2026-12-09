"use client";

import Link from "@/app/locale-link";
import { Copy } from "@/app/copy-edit";
import { FormEvent, useState } from "react";
import { giftCreditMaximumCents, giftCreditMinimumCents, giftCreditStepCents, giftMembershipDays, giftMembershipValueCents } from "@/lib/gift-offers";
import { useLocale, useLocalizedContent } from "@/lib/localized-content";
import { Button } from "@/app/page-primitives";

const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export default function BlackFridayPage() {
  const t = useLocalizedContent(useLocale());
  const [email, setEmail] = useState("");
  const [creditCents, setCreditCents] = useState(20000);
  const [delivery, setDelivery] = useState<"buyer" | "scheduled">("buyer");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [sendOn, setSendOn] = useState("2026-12-25");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function changeAmount(direction: -1 | 1) {
    setCreditCents((current) => Math.min(giftCreditMaximumCents, Math.max(giftCreditMinimumCents, current + direction * giftCreditStepCents)));
  }

  async function buy(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setMessage("");
    const stored = window.sessionStorage.getItem("volt-yard-gift-key") ?? crypto.randomUUID().replace(/-/g, "");
    window.sessionStorage.setItem("volt-yard-gift-key", stored);
    try {
      const response = await fetch("/api/gift-cards/checkout", {
        method: "POST",
        headers: { "content-type": "application/json", "idempotency-key": stored },
        body: JSON.stringify({ email, creditCents, delivery, recipientEmail, sendOn }),
      });
      const result: { url?: string; error?: string } = await response.json().catch(() => ({}));
      if (result.url) {
        window.location.assign(result.url);
        return;
      }
      setMessage(result.error ?? "Gift checkout is not available right now.");
    } catch {
      setMessage("Gift checkout is not available right now.");
    } finally {
      setSubmitting(false);
    }
  }

  return <main className="gift-offer">
    <section className="gift-offer-buy"><div className="wrap gift-offer-layout">
      <div>
        <p className="eyebrow"><Copy k="gift.eyebrow" fallback="Black Friday" /></p>
        <h1 className="heading-primary"><Copy k="gift.title" fallback="Gift the network." /></h1>
        <p><Copy k="gift.network" fallback="Amped Up Network is where EV owners get better answers, the right parts, and a specialist who works on these cars." /></p>
        <p><Copy k="gift.intro" fallback={`${giftMembershipDays} days of membership are included. Choose credit for any service or upgrade.`} /></p>
      </div>
      <form className="gift-offer-form" id="gift-form" onSubmit={buy}>
          <h2><Copy k="gift.form_title" fallback="Choose the credit" /></h2>
          <p><Copy k="gift.form_intro" fallback="Three months of Amped Up Network access are already included. Choose how much credit to set aside for a catalog service, an upgrade, or a partner visit." /></p>
          <div className="gift-amount-stepper">
            <button type="button" aria-label={t("gift.decrease_amount", "Decrease gift amount by 100 dollars")} onClick={() => changeAmount(-1)} disabled={creditCents <= giftCreditMinimumCents}>−</button>
            <strong>{money(creditCents)}</strong>
            <button type="button" aria-label={t("gift.increase_amount", "Increase gift amount by 100 dollars")} onClick={() => changeAmount(1)} disabled={creditCents >= giftCreditMaximumCents}>+</button>
          </div>
          <label><Copy k="gift.recipient_label" fallback="Their email" /><input required type="email" autoComplete="off" value={recipientEmail} onChange={(event) => setRecipientEmail(event.target.value)} placeholder="recipient@example.com" /></label>
          <label><Copy k="gift.buyer_label" fallback="Your email" /><input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
          <div className="gift-delivery-choices">
            <label className={delivery === "buyer" ? "is-selected" : undefined}>
              <input type="radio" name="delivery" checked={delivery === "buyer"} onChange={() => setDelivery("buyer")} />
              <strong><Copy k="gift.delivery_buyer" fallback="I will give it myself" /></strong>
              <span><Copy k="gift.delivery_buyer_note" fallback="Email me the private link. It is not sent to the recipient at checkout." /></span>
            </label>
            <label className={delivery === "scheduled" ? "is-selected" : undefined}>
              <input type="radio" name="delivery" checked={delivery === "scheduled"} onChange={() => setDelivery("scheduled")} />
              <strong><Copy k="gift.delivery_scheduled" fallback="Send the gift link on a date" /></strong>
              <span><Copy k="gift.delivery_scheduled_note" fallback="Perfect for Christmas morning, or any day you choose." /></span>
            </label>
          </div>
          {delivery === "scheduled" && <label className="gift-date-field"><Copy k="gift.delivery_date" fallback="Delivery date" /><input required type="date" value={sendOn} min={new Date().toISOString().slice(0, 10)} onChange={(event) => setSendOn(event.target.value)} onClick={(event) => { try { event.currentTarget.showPicker(); } catch { /* The picker is already open. */ } }} /></label>}
          <p className="gift-offer-summary">{t("gift.summary_prefix", "They get")} {money(giftMembershipValueCents)} {t("gift.summary_membership", "of membership, plus")} {money(creditCents)} {t("gift.summary_suffix", "for a service, an upgrade, or a partner visit.")}</p>
          <Button disabled={submitting}>{submitting ? t("gift.submitting", "Taking you to checkout...") : `${t("gift.give", "Give")} ${money(creditCents)}`}</Button>
          {message && <p className="form-message" role="alert">{message}</p>}
        </form>
        <p className="gift-offer-preview"><Link href="/gift-landing/example"><Copy k="gift.preview_link" fallback="Click here to see what they will get when they open the link." /></Link></p>
    </div></section>
  </main>;
}
