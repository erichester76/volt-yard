"use client";

import Link from "@/app/locale-link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Copy } from "@/app/copy-edit";
import { requestAccount } from "@/lib/account-gate";
import { useLocale, useLocalizedContent } from "@/lib/localized-content";
import { recordItemView } from "@/lib/record-item-view";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { ActionLink, Button } from "@/app/page-primitives";

type CatalogSection = "all" | "services" | "upgrades";
type ProductImage = { id: string; storage_path: string; alt_text: string; sort_order: number; url?: string };
type InstallationOption = { installation_product: { id: string; name: string; price_cents: number; active: boolean } | null };
type Product = { id: string; slug: string; name: string; description: string; long_description: string; price_cents: number; is_featured: boolean; category: { name: string; slug: string } | null; catalog_product_images: ProductImage[]; product_vehicle_compatibility: { vehicle: { id: string; make: string; model: string; model_year: number } | null }[]; catalog_product_installation_options: InstallationOption[] };
type GarageVehicle = { id: string; make: string; model: string; model_year: number };
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

const sectionCopy = {
  all: { empty: "Services and upgrades are coming soon. Check back shortly." },
  services: { empty: "Services are coming soon. Check back shortly." },
  upgrades: { empty: "Upgrades are coming soon. Check back shortly." },
} as const;

function DetailCopy({ value }: { value: string }) {
  return <>{value.trim().split(/\n\s*\n/).filter(Boolean).map((block, index) => {
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    const bullets = lines.length > 0 && lines.every((line) => /^[*-]\s+/.test(line));
    return bullets ? <ul key={index}>{lines.map((line, lineIndex) => <li key={lineIndex}>{line.replace(/^[*-]\s+/, "")}</li>)}</ul> : <p key={index}>{lines.join(" ")}</p>;
  })}</>;
}

function compatibilityLabel(product: Product, t: (key: string, fallback: string) => string) {
  const compatibility = product.product_vehicle_compatibility.map((row) => row.vehicle && `${row.vehicle.model_year} ${row.vehicle.make} ${row.vehicle.model}`).filter(Boolean);
  return compatibility.length ? `${t("catalog.compatible", "Compatible")}: ${compatibility.join(", ")}` : t("catalog.compatible_any", "Compatible with eligible EVs");
}

export default function CatalogPage({ section = "all" }: { section?: CatalogSection }) {
  const t = useLocalizedContent(useLocale());
  const [products, setProducts] = useState<Product[]>([]);
const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [message, setMessage] = useState("");
  const [expandedProductId, setExpandedProductId] = useState<string | null>(null);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(24);
  const [garage, setGarage] = useState<GarageVehicle[]>([]);
  const [vehicleFilterId, setVehicleFilterId] = useState("");
  const [sort, setSort] = useState<"name" | "price-asc" | "price-desc">("name");
  const [installationOffer, setInstallationOffer] = useState<{ productId: string; service: { id: string; name: string; price_cents: number } } | null>(null);
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const viewParam = searchParams.get("view");
  const view: CatalogSection = viewParam === "services" || viewParam === "upgrades" ? viewParam : section;
  const copy = sectionCopy[view];

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const db = createBrowserSupabaseClient();
    db.from("catalog_products").select("id,slug,name,description,long_description,price_cents,is_featured,category:catalog_categories(name,slug),catalog_product_images(id,storage_path,alt_text,sort_order),product_vehicle_compatibility(vehicle:vehicle_catalog(id,make,model,model_year)),catalog_product_installation_options(installation_product:catalog_products!catalog_product_installation_options_installation_product_id_fkey(id,name,price_cents,active))").eq("active", true).order("name").limit(1000).then(async ({ data, error }) => {
      if (error) return setMessage("Services and upgrades are temporarily unavailable.");
      const signedProducts = await Promise.all((data ?? []).map(async (product) => ({
        ...product,
        catalog_product_images: await Promise.all([...(product.catalog_product_images ?? [])].sort((left, right) => left.sort_order - right.sort_order).map(async (image) => ({
          ...image,
          url: (await db.storage.from("catalog-product-images").createSignedUrl(image.storage_path, 3600)).data?.signedUrl,
        }))),
        product_vehicle_compatibility: (product.product_vehicle_compatibility ?? []).map((compatibility) => ({
          ...compatibility,
          vehicle: Array.isArray(compatibility.vehicle) ? compatibility.vehicle[0] ?? null : compatibility.vehicle,
        })),
        catalog_product_installation_options: (product.catalog_product_installation_options ?? []).map((option) => ({
          ...option,
          installation_product: Array.isArray(option.installation_product) ? option.installation_product[0] ?? null : option.installation_product,
        })),
      })));
      setProducts(signedProducts as unknown as Product[]);
setFeaturedProducts(signedProducts.filter((p) => p.is_featured) as unknown as Product[]);
    });
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const db = createBrowserSupabaseClient();
    void db.auth.getUser().then(({ data: auth }) => {
      if (!auth.user) return;
      void db.from("profile_vehicles").select("vehicle:vehicle_catalog(id,make,model,model_year)").eq("owner_id", auth.user.id).order("created_at").then(({ data }) => {
        setGarage(((data ?? []) as { vehicle: GarageVehicle | GarageVehicle[] | null }[]).map((row) => (Array.isArray(row.vehicle) ? row.vehicle[0] : row.vehicle)).filter(Boolean) as GarageVehicle[]);
      });
    });
  }, []);

  const closeProduct = useCallback(() => {
    setExpandedProductId(null);
    if (!searchParams.get("product")) return;
    const next = new URLSearchParams(searchParams.toString());
    next.delete("product");
    const queryString = next.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  useEffect(() => {
    if (!expandedProductId) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") closeProduct();
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [closeProduct, expandedProductId]);

  async function addToCart(productId: string) {
    if (!isSupabaseConfigured) return setMessage("Services and upgrades require Supabase configuration.");
    const db = createBrowserSupabaseClient();
    const { data: auth } = await db.auth.getUser();
    if (!auth.user) {
      requestAccount("sign-up");
      return false;
    }
    let { data: cart } = await db.from("carts").select("id").eq("user_id", auth.user.id).eq("status", "active").maybeSingle();
    if (!cart) {
      const created = await db.from("carts").insert({ user_id: auth.user.id }).select("id").single();
      if (created.error || !created.data) { setMessage("Could not create your cart."); return false; }
      cart = created.data;
    }
    const { error } = await db.from("cart_items").upsert({ cart_id: cart.id, product_id: productId, quantity: 1 }, { onConflict: "cart_id,product_id" });
    setMessage(error ? error.message : "Added to your cart.");
    if (!error) window.dispatchEvent(new Event("volt-yard-cart-updated"));
    return !error;
  }

  function installationFor(productId: string) {
    const product = products.find((entry) => entry.id === productId);
    return product?.catalog_product_installation_options.find((option) => option.installation_product?.active)?.installation_product ?? null;
  }

  async function add(productId: string) {
    const added = await addToCart(productId);
    if (!added) return;
    const service = installationFor(productId);
    if (service) setInstallationOffer({ productId, service });
  }

  function declineInstallation() {
    setInstallationOffer(null);
  }

  async function acceptInstallation() {
    if (!installationOffer) return;
    const { service } = installationOffer;
    setInstallationOffer(null);
    await addToCart(service.id);
  }

  const sectionProducts = products.filter((product) => view === "all" || (view === "services" ? product.category?.slug === "services" : product.category?.slug !== "services"));
  const normalizedQuery = query.trim().toLowerCase();
  const filteredProducts = sectionProducts.filter((product) => {
    if (normalizedQuery && !`${product.name} ${product.description}`.toLowerCase().includes(normalizedQuery)) return false;
    if (!vehicleFilterId) return true;
    return !product.product_vehicle_compatibility.length || product.product_vehicle_compatibility.some((row) => row.vehicle?.id === vehicleFilterId);
  });
  const sortedProducts = [...filteredProducts].sort((left, right) => {
    if (left.is_featured !== right.is_featured) return left.is_featured ? -1 : 1;
    if (sort === "price-asc") return left.price_cents - right.price_cents;
    if (sort === "price-desc") return right.price_cents - left.price_cents;
    return left.name.localeCompare(right.name);
  });
  const featuredInView = featuredProducts.filter((product) => sectionProducts.some((sectionProduct) => sectionProduct.id === product.id));
  const visibleProducts = sortedProducts.slice(0, visibleCount);
  const expandedProduct = sectionProducts.find((product) => product.id === expandedProductId) ?? null;
  const gallery = expandedProduct?.catalog_product_images.filter((image) => image.url) ?? [];
  const selectedImage = gallery.find((image) => image.id === selectedImageId) ?? gallery[0];

  function openProduct(product: Product) {
    setExpandedProductId(product.id);
    setSelectedImageId(product.catalog_product_images.find((image) => image.url)?.id ?? null);
    if (isSupabaseConfigured) void recordItemView(createBrowserSupabaseClient(), "product", product.slug);
  }

  useEffect(() => {
    const slug = searchParams.get("product");
    if (!slug) return;
    const match = sectionProducts.find((product) => product.slug === slug);
    if (match) {
      setExpandedProductId(match.id);
      if (isSupabaseConfigured) void recordItemView(createBrowserSupabaseClient(), "product", match.slug);
    }
  }, [searchParams, sectionProducts]);

  return <main className="commerce wrap">
    <h1 className="sr-only"><Copy k="chrome.nav.store" fallback="Store" /></h1>
    <nav className="catalog-tabs" aria-label={t("catalog.tabs_label", "Store sections")}>
      <Link href="/catalog" aria-current={view === "all" ? "page" : undefined}><Copy k="catalog.tab_all" fallback="Everything" /></Link>
      <Link href="/catalog?view=services" aria-current={view === "services" ? "page" : undefined}><Copy k="catalog.tab_services" fallback="Services" /></Link>
      <Link href="/catalog?view=upgrades" aria-current={view === "upgrades" ? "page" : undefined}><Copy k="catalog.tab_upgrades" fallback="Upgrades" /></Link>
    </nav>
    <p className="catalog-membership">
      <ActionLink href="/membership" variant="secondary">
        <Copy k="catalog.membership_action" fallback="Explore membership and pricing" />
      </ActionLink>
    </p>
    {featuredInView.length > 0 && (
      <section className="featured-products" aria-label={t("catalog.featured", "Featured")}>
        <p className="eyebrow"><Copy k="catalog.featured" fallback="Featured" /></p>
        {featuredInView.map((product) => {
          const preview = product.catalog_product_images.find((image) => image.url);
          return (
            <article className="catalog-card" key={product.id}>
              <button className="catalog-card-open" type="button" aria-haspopup="dialog" aria-controls={`catalog-product-${product.id}-details`} onClick={() => openProduct(product)}>
                {preview && <Image src={preview.url!} alt="" width={640} height={360} unoptimized />}
                <p className="eyebrow">{product.category?.slug === "services" ? t("catalog.badge_services", "Services") : t("catalog.badge_upgrades", "Upgrades")}</p>
                <h2>{product.name}</h2>
                <p>{product.description}</p>
                <span>{t("catalog.view_details", "View details")}</span>
              </button>
              <footer><strong>{money(product.price_cents)}</strong><Button onClick={() => add(product.id)}>{t("catalog.add_to_cart", "Add to cart")}</Button></footer>
            </article>
          );
        })}
      </section>
    )}
    {message && <p className="form-message">{message}</p>}
    <div className="catalog-tools">
      <label><Copy k="catalog.search_label" fallback="Search" /><input value={query} onChange={(event) => { setQuery(event.target.value); setVisibleCount(24); }} placeholder={t(`catalog.search_placeholder_${view}`, view === "services" ? "Search services" : view === "upgrades" ? "Search upgrades" : "Search the store")} /></label>
      {garage.length > 0 && <label><Copy k="catalog.vehicle_label" fallback="Vehicle" /><select value={vehicleFilterId} onChange={(event) => { setVehicleFilterId(event.target.value); setVisibleCount(24); }}><option value="">{t("catalog.all_vehicles", "All vehicles")}</option>{garage.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.model_year} {vehicle.make} {vehicle.model}</option>)}</select></label>}
      <label><Copy k="catalog.sort_label" fallback="Sort" /><select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}><option value="name">{t("catalog.sort_name", "Name")}</option><option value="price-asc">{t("catalog.sort_price_asc", "Price: low to high")}</option><option value="price-desc">{t("catalog.sort_price_desc", "Price: high to low")}</option></select></label>
      <p>{filteredProducts.length} {t(`catalog.count_${view}`, view === "services" ? "services" : view === "upgrades" ? "upgrades" : "items")}</p>
    </div>
    <section className="catalog-grid">{visibleProducts.map((product) => {
      const categoryLabel = product.category?.slug === "services" ? t("catalog.badge_services", "Services") : t("catalog.badge_upgrades", "Upgrades");
      const detailId = `catalog-product-${product.id}-details`;
      const preview = product.catalog_product_images.find((image) => image.url);
      const fitLabels = [...new Set(product.product_vehicle_compatibility.map((row) => row.vehicle && `${row.vehicle.model_year} ${row.vehicle.make} ${row.vehicle.model}`).filter(Boolean) as string[])];
      return <article className="catalog-card" key={product.id}>
        <button className="catalog-card-open" type="button" aria-haspopup="dialog" aria-controls={detailId} onClick={() => openProduct(product)}>
          {preview && <Image src={preview.url!} alt="" width={640} height={360} unoptimized />}
          <p className="eyebrow">{categoryLabel}</p>
          <h2>{product.name}</h2>
          <p>{product.description}</p>
          {fitLabels.length > 0 && <p className="catalog-card-fit" aria-label={t("catalog.fit_label", "Vehicle compatibility")}>{fitLabels.slice(0, 3).map((label) => <span key={label}>{label}</span>)}{fitLabels.length > 3 && <span>+{fitLabels.length - 3} {t("catalog.more", "more")}</span>}</p>}
          <span>{t("catalog.view_details", "View details")}</span>
        </button>
        <footer><strong>{money(product.price_cents)}</strong><Button onClick={() => add(product.id)}>{t("catalog.add_to_cart", "Add to cart")}</Button></footer>
      </article>;
    })}{!filteredProducts.length && !message && <p className="empty-copy">{normalizedQuery ? t("catalog.no_matches", "Nothing matches that search.") : vehicleFilterId ? t("catalog.no_vehicle_matches", "Nothing in this view is listed as compatible with that vehicle. Try All vehicles.") : <Copy k={`catalog.${view}.empty`} fallback={copy.empty} />}</p>}</section>
    {visibleProducts.length < filteredProducts.length && <p className="catalog-more"><button type="button" onClick={() => setVisibleCount((count) => count + 24)}>{t("catalog.show_more", "Show more")}</button></p>}
    {installationOffer && <div className="modal-backdrop" role="presentation" onClick={declineInstallation}>
      <section className="installation-offer" role="dialog" aria-modal="true" aria-labelledby="installation-offer-title" onClick={(event) => event.stopPropagation()}>
        <h2 id="installation-offer-title">{t("catalog.installation_title", "Add professional installation?")}</h2>
        <p>{installationOffer.service.name}</p>
        <strong>{money(installationOffer.service.price_cents)}</strong>
        <div className="installation-offer-actions">
          <Button onClick={() => void acceptInstallation()}>{t("catalog.installation_accept", "Add installation")}</Button>
          <button type="button" className="installation-offer-decline" onClick={declineInstallation}>{t("catalog.installation_decline", "No thanks")}</button>
        </div>
      </section>
    </div>}
    {expandedProduct && <div className="modal-backdrop" role="presentation" onClick={closeProduct}>
      <section className="catalog-detail-dialog" id={`catalog-product-${expandedProduct.id}-details`} role="dialog" aria-modal="true" aria-labelledby={`catalog-product-${expandedProduct.id}-title`} onClick={(event) => event.stopPropagation()}>
        <button className="close" type="button" aria-label={t("catalog.close_details", "Close product details")} onClick={closeProduct}>×</button>
        <div className="catalog-detail-layout">
          <div className="catalog-gallery" aria-label={`${expandedProduct.name} images`}>
            {selectedImage && <Image src={selectedImage.url!} alt={selectedImage.alt_text} width={1200} height={900} unoptimized />}
            {gallery.length > 1 && <div className="catalog-gallery-thumbs">{gallery.map((image) => <button className={image.id === selectedImage?.id ? "is-selected" : undefined} type="button" key={image.id} aria-label={image.alt_text} aria-pressed={image.id === selectedImage?.id} onClick={() => setSelectedImageId(image.id)}><Image src={image.url!} alt="" width={160} height={120} unoptimized /></button>)}</div>}
          </div>
          <div className="catalog-detail-copy">
            <p className="eyebrow">{expandedProduct.category?.slug === "services" ? t("catalog.badge_services", "Services") : t("catalog.badge_upgrades", "Upgrades")}</p>
            <h2 id={`catalog-product-${expandedProduct.id}-title`}>{expandedProduct.name}</h2>
            <p>{expandedProduct.description}</p>
            {expandedProduct.long_description && <DetailCopy value={expandedProduct.long_description} />}
            <small>{compatibilityLabel(expandedProduct, t)}</small>
            <footer><strong>{money(expandedProduct.price_cents)}</strong><Button onClick={() => add(expandedProduct.id)}>{t("catalog.add_to_cart", "Add to cart")}</Button></footer>
          </div>
        </div>
      </section>
    </div>}
  </main>;
}
