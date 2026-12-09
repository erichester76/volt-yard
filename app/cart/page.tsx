"use client";

import Link from "@/app/locale-link";
import { useEffect, useState } from "react";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { Button, PageHeader } from "@/app/page-primitives";

type Item = { id: string; quantity: number; vehicle_id: string | null; product: { name: string; price_cents: number } | null };
type Vehicle = { id: string; make: string; model: string; model_year: number };
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export default function CartPage() {
  const [cartId, setCartId] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState("");
  const [giftCreditCents, setGiftCreditCents] = useState(0);
  const [locationText, setLocationText] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);

  async function load() {
    if (!isSupabaseConfigured) return;
    const db = createBrowserSupabaseClient();
    const { data: auth } = await db.auth.getUser();
    if (!auth.user) return setMessage("Sign in from services & upgrades to use a cart.");
    const { data: cart } = await db.from("carts").select("id,cart_items(id,quantity,vehicle_id,product:catalog_products(name,price_cents))").eq("user_id", auth.user.id).eq("status", "active").maybeSingle();
    setCartId(cart?.id ?? "");
    setItems((cart?.cart_items ?? []).map((item) => ({ ...item, product: Array.isArray(item.product) ? item.product[0] ?? null : item.product })) as unknown as Item[]);
    const { data: vehicleRows } = await db.from("vehicle_catalog").select("id,make,model,model_year").not("powertrain", "is", null).order("make").limit(500);
    setVehicles((vehicleRows ?? []) as Vehicle[]);
  }

  useEffect(() => { void load(); }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    void (async () => {
      const db = createBrowserSupabaseClient();
      const { data } = await db.auth.getSession();
      if (!data.session) return;
      const response = await fetch("/api/gift-cards/balance", { headers: { authorization: `Bearer ${data.session.access_token}` } }).catch(() => null);
      if (!response?.ok || cancelled) return;
      const payload: { remainingCents?: number } = await response.json().catch(() => ({}));
      if (!cancelled) setGiftCreditCents(payload.remainingCents ?? 0);
    })();
    return () => { cancelled = true; };
  }, []);

  async function remove(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
    const { error } = await createBrowserSupabaseClient().from("cart_items").delete().eq("id", id);
    if (error) { setMessage(error.message); void load(); }
    else window.dispatchEvent(new Event("volt-yard-cart-updated"));
  }

  async function setItemVehicle(itemId: string, nextVehicleId: string) {
    const vehicleValue = nextVehicleId || null;
    setItems((current) => current.map((item) => item.id === itemId ? { ...item, vehicle_id: vehicleValue } : item));
    const { error } = await createBrowserSupabaseClient().from("cart_items").update({ vehicle_id: vehicleValue }).eq("id", itemId);
    if (error) { setMessage(error.message); void load(); }
  }

  async function setQuantity(id: string, quantity: number) {
    const next = Math.min(10, Math.max(1, quantity));
    if (next === quantity) return;
    setItems((current) => current.map((item) => item.id === id ? { ...item, quantity: next } : item));
    const { error } = await createBrowserSupabaseClient().from("cart_items").update({ quantity: next }).eq("id", id);
    if (error) { setMessage(error.message); void load(); }
    else window.dispatchEvent(new Event("volt-yard-cart-updated"));
  }

  async function checkout() {
    if (checkingOut || !cartId || !items.length) return;
    setCheckingOut(true);
    setMessage("");
    try {
      const db = createBrowserSupabaseClient();
      const { data: session } = await db.auth.getSession();
      if (!session.session) { setMessage("Sign in before checkout."); return; }
      const response = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${session.session.access_token}`, "idempotency-key": crypto.randomUUID() }, body: JSON.stringify({ cartId, vehicleId: vehicleId || null, locationText, notes, useGiftCredit: true }) });
      const data: { url?: string; error?: string } = await response.json().catch(() => ({}));
      if (data.url) { window.location.assign(data.url); return; }
      setMessage(data.error ?? "Could not begin checkout.");
    } catch { setMessage("Could not begin checkout. Please try again."); } finally { setCheckingOut(false); }
  }

  const subtotal = items.reduce((sum, item) => sum + item.quantity * (item.product?.price_cents ?? 0), 0);
  const giftCreditApplied = Math.min(giftCreditCents, subtotal);
  const estimatedTotal = subtotal - giftCreditApplied;

  return <main className="commerce wrap">
    <PageHeader className="commerce-head" eyebrow="Your cart" title="Set up service." intro="Payment is completed only on Stripe Checkout. We send paid service requests to compatible installers." />
    {message && <p className="form-message">{message}</p>}
    {items.length ? <section className="cart-layout">
      <div className="cart-items">
        {items.map((item) => <article className="cart-item" key={item.id}>
          <div className="cart-item-main">
            <strong>{item.product?.name}</strong>
            <p className="cart-unit-price">{money(item.product?.price_cents ?? 0)} each</p>
            <div className="cart-quantity">
              <button type="button" onClick={() => void setQuantity(item.id, item.quantity - 1)} disabled={item.quantity <= 1} aria-label={`Decrease ${item.product?.name ?? "item"} quantity`}>−</button>
              <span aria-live="polite">Quantity {item.quantity}</span>
              <button type="button" onClick={() => void setQuantity(item.id, item.quantity + 1)} disabled={item.quantity >= 10} aria-label={`Increase ${item.product?.name ?? "item"} quantity`}>+</button>
            </div>
            <label className="cart-line-vehicle">Vehicle for this line
              <select value={item.vehicle_id ?? ""} onChange={(event) => void setItemVehicle(item.id, event.target.value)}>
                <option value="">Choose later</option>
                {vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.model_year} {vehicle.make} {vehicle.model}</option>)}
              </select>
            </label>
          </div>
          <div className="cart-item-price">
            <strong>{money((item.product?.price_cents ?? 0) * item.quantity)}</strong>
            <button className="cart-remove" onClick={() => void remove(item.id)}>Remove</button>
          </div>
        </article>)}
      </div>
      <aside className="checkout-card cart-summary">
        <h2>Order summary</h2>
        <dl className="cart-totals">
          <div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
          <div><dt>Gift credit</dt><dd>{giftCreditApplied > 0 ? `−${money(giftCreditApplied)}` : "Applied at checkout"}</dd></div>
          <div className="cart-total"><dt>Estimated total</dt><dd>{money(estimatedTotal)}</dd></div>
        </dl>
        <p className="cart-member-note">Future member discounts are planned and not yet available.</p>
        <label>Vehicle if a line has none (optional)
          <select value={vehicleId} onChange={(event) => setVehicleId(event.target.value)}>
            <option value="">None</option>
            {vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.model_year} {vehicle.make} {vehicle.model}</option>)}
          </select>
        </label>
        <label>City, state, or ZIP<input value={locationText} onChange={(event) => setLocationText(event.target.value)} placeholder="Used to guide installers" /></label>
        <label>Request notes<textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Access, timing, or vehicle details" /></label>
        <Button disabled={checkingOut} onClick={checkout}>{checkingOut ? "Opening Stripe..." : "Continue to Stripe Checkout"}</Button>
      </aside>
    </section> : <section className="empty-cart">
      <h2>Your cart is empty.</h2>
      <p>Start with a service or an upgrade, then add it to your cart.</p>
      <div className="empty-cart-links">
        <Link href="/catalog?view=services">Browse services</Link>
        <Link href="/catalog?view=upgrades">Browse upgrades</Link>
        <Link href="/catalog">See everything</Link>
      </div>
    </section>}
  </main>;
}
