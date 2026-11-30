// One-time ops script: downloads vendor product images for the imported
// EVOffer and Ohmmu catalog products, uploads them to the private
// `catalog-product-images` bucket, and creates catalog_product_images rows.
//
// Run: node --env-file=.env.local scripts/import-product-images.mjs
// Requires SUPABASE_URL and SUPABASE_SECRET_KEY (server-only). Skips any
// product that already has images, so it is safe to re-run.

import { createClient } from "@supabase/supabase-js";

const maxImagesPerProduct = 3;
const maxImageBytes = 10 * 1024 * 1024;
const allowedTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);
const browserUserAgent =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

// catalog slug -> { vendor, handle }
const manifest = {
  "evoffer-model-3-electric-frunk": { vendor: "evoffer", handle: "model-3-electric-frunk" },
  "evoffer-model-3-electric-tailgate": { vendor: "evoffer", handle: "model-3-electric-tailgate" },
  "evoffer-model-3-sr-speaker-activation": { vendor: "evoffer", handle: "model-3-sr-speaker-activation" },
  "evoffer-model-3-y-2025-gear-stalk": { vendor: "evoffer", handle: "model-3-y-2025-gear-stalk" },
  "evoffer-model-3-y-digital-rear-view-mirror": { vendor: "evoffer", handle: "model-3-y-digital-rearview-mirror" },
  "evoffer-model-3-y-frunk-knock-kit": { vendor: "evoffer", handle: "model-3-y-frunk-knock-activation-kit" },
  "evoffer-model-3-y-fusionlink": { vendor: "evoffer", handle: "model-3-y-fusionlink" },
  "evoffer-model-3-y-hdmi-interface": { vendor: "evoffer", handle: "model-3-y-hdmi-interface" },
  "evoffer-model-3-y-heated-steering-module": { vendor: "evoffer", handle: "model-3-y-heated-steering-wheel-module-v2" },
  "evoffer-model-3-y-highland-steering-wheel": { vendor: "evoffer", handle: "model-3-y-highland-style-round-steering-wheel" },
  "evoffer-model-3-y-instrument-cluster": { vendor: "evoffer", handle: "model-3-y-10-8-rectangular-instrument-cluster" },
  "evoffer-model-3-y-ludicrous-style-sport-seats": { vendor: "evoffer", handle: "model-3-y-ludicrous-style-sport-seats" },
  "evoffer-model-3-y-oem-ambient-light": { vendor: "evoffer", handle: "model-3-y-oem-style-ambient-light" },
  "evoffer-model-3-y-plaid-style-sport-seats": { vendor: "evoffer", handle: "model-3-y-plaid-style-performance-sport-seats" },
  "evoffer-model-3-y-second-row-display": { vendor: "evoffer", handle: "model-3-y-8-6-second-row-entertainment-system" },
  "evoffer-model-3-y-tailgate-foot-activation": { vendor: "evoffer", handle: "model-3-y-tailgate-foot-activation" },
  "evoffer-model-3-y-ultra-bright-led": { vendor: "evoffer", handle: "model-3-y-ultra-bright-led" },
  "evoffer-model-3-y-unmuted-audio": { vendor: "evoffer", handle: "model-3-y-unmuted-audio-speaker-upgrade" },
  "evoffer-model-s-electric-frunk": { vendor: "evoffer", handle: "model-s-electric-frunk" },
  "evoffer-model-s-x-tailgate-foot-activation": { vendor: "evoffer", handle: "model-s-x-tailgate-foot-activation" },
  "evoffer-model-s-x-ultra-bright-led": { vendor: "evoffer", handle: "model-s-x-ultra-bright-led" },
  "evoffer-model-x-electric-frunk": { vendor: "evoffer", handle: "model-x-electric-frunk" },
  "evoffer-model-y-electric-frunk": { vendor: "evoffer", handle: "model-y-electric-frunk" },
  "evoffer-model-y-rear-seat-extension": { vendor: "evoffer", handle: "model-y-rear-seat-base-lengthening-kit" },
  "ohmmu-b19-lithium-model-3": { vendor: "ohmmu", handle: "b19-lithium-12v-battery-for-tesla-model-3" },
  "ohmmu-b19-lithium-model-y": { vendor: "ohmmu", handle: "b19-lithium-12v-battery-for-tesla-model-y" },
  "ohmmu-b19-sodium-model-3": { vendor: "ohmmu", handle: "b19-sodium-12v-battery-for-tesla-model-3" },
  "ohmmu-b19-sodium-model-y": { vendor: "ohmmu", handle: "b19-sodium-12v-battery-for-tesla-model-y" },
  "ohmmu-b19r-lithium-model-x": { vendor: "ohmmu", handle: "b19r-lithium-12v-battery-for-tesla-model-x" },
  "ohmmu-b19r-sodium-model-x": { vendor: "ohmmu", handle: "b19r-sodium-12v-battery-for-tesla-model-x" },
  "ohmmu-u1r-lithium-model-s": { vendor: "ohmmu", handle: "u1r-lithium-12v-battery-for-tesla-model-s" },
  "ohmmu-u1r-sodium-model-s": { vendor: "ohmmu", handle: "u1r-sodium-12v-battery-for-tesla-model-s" },
};

const decodeEntities = (text) =>
  text
    .replace(/&#8243;|&#8221;/g, "″")
    .replace(/&#038;|&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'");

async function fetchJson(url, headers = {}) {
  const response = await fetch(url, { headers: { "user-agent": browserUserAgent, ...headers } });
  if (!response.ok) throw new Error(`GET ${url} failed with ${response.status}`);
  return response.json();
}

async function loadVendorProducts() {
  const evofferPages = [];
  for (const page of [1, 2, 3]) {
    const products = await fetchJson(`https://evoffer.com/wp-json/wc/store/v1/products?per_page=100&page=${page}`);
    if (!Array.isArray(products) || !products.length) break;
    evofferPages.push(...products);
  }
  const ohmmu = await fetchJson("https://ohmmu.com/products.json?limit=250");
  const byHandle = new Map();
  for (const product of evofferPages) {
    byHandle.set(`evoffer:${product.slug}`, (product.images ?? []).filter((image) => image.src).map((image) => ({ src: image.src, alt: decodeEntities(image.alt || "") })));
  }
  for (const product of ohmmu.products ?? []) {
    byHandle.set(`ohmmu:${product.handle}`, (product.images ?? []).filter((image) => image.src).map((image) => ({ src: image.src, alt: decodeEntities(image.alt || "") })));
  }
  return byHandle;
}

async function downloadImage(url) {
  const response = await fetch(url, { headers: { "user-agent": browserUserAgent, referer: new URL(url).origin + "/" } });
  if (!response.ok) throw new Error(`download ${url} failed with ${response.status}`);
  const contentType = (response.headers.get("content-type") || "").split(";")[0].trim();
  if (!allowedTypes.has(contentType)) throw new Error(`unsupported content type ${contentType}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.byteLength > maxImageBytes) throw new Error(`image exceeds ${maxImageBytes} bytes`);
  return { buffer, extension: allowedTypes.get(contentType) };
}

async function main() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !serviceKey) throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY are required.");

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data: catalogProducts, error: catalogError } = await admin
    .from("catalog_products")
    .select("id,slug,name,catalog_product_images(id)")
    .in("slug", Object.keys(manifest));
  if (catalogError) throw new catalogError;

  const vendorProducts = await loadVendorProducts();
  let imported = 0;
  let skipped = 0;
  for (const product of catalogProducts ?? []) {
    if (product.catalog_product_images?.length) {
      console.log(`skip ${product.slug} (already has ${product.catalog_product_images.length} images)`);
      skipped += 1;
      continue;
    }
    const source = manifest[product.slug];
    const vendorImages = vendorProducts.get(`${source.vendor}:${source.handle}`);
    if (!vendorImages?.length) {
      console.log(`warn ${product.slug} has no vendor images for ${source.handle}`);
      continue;
    }
    let stored = 0;
    for (const [index, image] of vendorImages.slice(0, maxImagesPerProduct).entries()) {
      try {
        const { buffer, extension } = await downloadImage(image.src);
        const storagePath = `${product.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await admin.storage
          .from("catalog-product-images")
          .upload(storagePath, buffer, { contentType: `image/${extension === "jpg" ? "jpeg" : extension}` });
        if (uploadError) throw uploadError;
        const alt = (image.alt || `${product.name} product photo`).slice(0, 280);
        const { error: insertError } = await admin
          .from("catalog_product_images")
          .insert({ product_id: product.id, storage_path: storagePath, alt_text: alt, sort_order: index });
        if (insertError) {
          await admin.storage.from("catalog-product-images").remove([storagePath]);
          throw insertError;
        }
        stored += 1;
      } catch (error) {
        console.log(`error ${product.slug} image ${index + 1}: ${error.message}`);
      }
    }
    if (stored) imported += 1;
    console.log(`${product.slug}: stored ${stored} of ${Math.min(vendorImages.length, maxImagesPerProduct)} images`);
  }
  console.log(`done: ${imported} products imported, ${skipped} skipped`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
