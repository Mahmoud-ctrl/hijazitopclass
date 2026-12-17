"use client";
import { ImagePlus, Loader2, Star, X } from "lucide-react";
import Image from "next/image";
import { startTransition, useActionState, useRef, useState } from "react";
import { saveProduct, type FormState } from "@/app/admin/actions";
import { categoryTree } from "@/lib/categories";
import { conditionLabel, MAX_CONDITION_LENGTH } from "@/lib/conditions";
import { DEFAULT_DEPOSIT_PERCENT, DEPOSIT_OPTIONS, lineDeposit, SUGGEST_DEPOSIT_FROM } from "@/lib/deposit";
import { formatPrice } from "@/lib/format";
import { compressImage } from "@/lib/compress-image";
import { formatSpecs, MAX_SPEC_ROWS, parseSpecs } from "@/lib/specs";
import { SpecsTable } from "@/components/store/specs-table";
import type { Category, Product } from "@/lib/types";
import { uploadPhoto } from "@/lib/upload-photo";
import { Card } from "./ui";

/** Dropdown choice that shows a box to type another condition. Never saved. */
const NEW_CONDITION = "+new";
const MAX_IMAGES = 10;
const MAX_BYTES = 5 * 1024 * 1024;

export function ProductForm({
  product,
  categories,
  conditions,
  listQuery = "",
}: {
  product?: Product;
  categories: Category[];
  /** Built-in conditions and the custom ones in use. */
  conditions: string[];
  /** Page and search of the products list to return to after saving. */
  listQuery?: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, null);
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [categoryId, setCategoryId] = useState(product?.category_id ?? "");
  const [typedBrand, setTypedBrand] = useState(product?.brand ?? "");
  const [condition, setCondition] = useState(product?.condition ?? "new");
  const addingCondition = condition === NEW_CONDITION;
  const [trackStock, setTrackStock] = useState(product?.track_stock ?? true);
  const [price, setPrice] = useState(String(product?.price ?? ""));
  const [requiresDeposit, setRequiresDeposit] = useState(Boolean(product?.deposit_percent));
  const [depositPercent, setDepositPercent] = useState(product?.deposit_percent ?? DEFAULT_DEPOSIT_PERCENT);
  const depositFor = (percent: number) => lineDeposit({ price: Number(price) || 0, percent });
  const deposit = depositFor(depositPercent);
  const depositLabel = (percent: number) => (depositFor(percent) > 0 ? `${percent}% (${formatPrice(depositFor(percent))})` : `${percent}% of the price`);
  // A percentage set some other way (e.g. in Supabase) stays available.
  const depositOptions = [...new Set([...DEPOSIT_OPTIONS, product?.deposit_percent ?? DEFAULT_DEPOSIT_PERCENT])].sort((a, b) => a - b);

  // A subcategory of a "subcategories are brands" category (Laptops -> HP) sets the brand.
  const byId = new Map(categories.map((c) => [c.id, c]));
  const brandFor = (id: string) => {
    const cat = byId.get(id);
    const parent = cat?.parent_id ? byId.get(cat.parent_id) : undefined;
    return parent?.children_are_brands ? cat!.name : null;
  };
  const lockedBrand = brandFor(categoryId);
  const lockedPath = lockedBrand ? `${byId.get(byId.get(categoryId)!.parent_id!)!.name} › ${lockedBrand}` : "";

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploadError(null);
    setUploading(true);
    const added: string[] = [];
    for (const picked of Array.from(files).slice(0, MAX_IMAGES - images.length)) {
      if (!picked.type.startsWith("image/")) continue;
      // Shrunk and turned into WebP first, so big phone photos fit under the limit.
      const file = await compressImage(picked);
      if (file.size > MAX_BYTES) {
        setUploadError(`${picked.name} is still larger than 5 MB after shrinking it.`);
        continue;
      }
      const result = await uploadPhoto(file, "products", picked.name);
      if ("error" in result) {
        setUploadError(result.error);
        continue;
      }
      added.push(result.url);
    }
    setImages((prev) => [...prev, ...added]);
    setUploading(false);
    if (fileInput.current) fileInput.current.value = "";
  }

  const specsText = formatSpecs(product?.specs ?? []);
  const [specsDraft, setSpecsDraft] = useState(specsText);
  const previewSpecs = parseSpecs(specsDraft);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="grid gap-6 lg:grid-cols-3"
    >
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="list_query" value={listQuery} />
      <input type="hidden" name="images" value={JSON.stringify(images)} />

      <div className="space-y-6 lg:col-span-2">
        <Card className="space-y-4 p-5">
          <Field label="Product name" required>
            <input
              name="name"
              required
              defaultValue={product?.name}
              className="input"
              placeholder="e.g. ASUS TUF Gaming F15 i7 RTX 4060"
            />
          </Field>
          <Field
            label="Brand"
            hint={lockedBrand ? `Set by the category ${lockedPath}. Pick another category to change it.` : undefined}
          >
            <input
              name="brand"
              value={lockedBrand ?? typedBrand}
              onChange={(e) => setTypedBrand(e.target.value)}
              readOnly={Boolean(lockedBrand)}
              className={`input ${lockedBrand ? "cursor-not-allowed bg-zinc-50 font-semibold" : ""}`}
              placeholder="ASUS, Lenovo, NVIDIA…"
            />
          </Field>
          <Field label="Description">
            <textarea name="description" rows={5} defaultValue={product?.description ?? ""} className="input" />
          </Field>
          <Field label="Specifications" hint="One per line as Label: Value (RAM: 16GB DDR5). You can also paste a whole spec sheet: a heading like WIRELESS FEATURES or Interface: groups the lines under it.">
            <textarea
              name="specs"
              rows={10}
              defaultValue={specsText}
              onChange={(e) => setSpecsDraft(e.target.value)}
              className="input font-mono text-xs"
              placeholder={"CPU: Intel Core i7-13620H\nGPU: NVIDIA RTX 4060 8GB\nRAM: 16GB DDR5\nStorage: 512GB NVMe SSD\nDisplay: 15.6\" FHD 144Hz"}
            />
          </Field>
          {previewSpecs.length > 0 && (
            <div>
              <p className="text-xs font-medium text-zinc-500">
                Preview: how it will look on the product page
                {previewSpecs.length > MAX_SPEC_ROWS && (
                  <span className="text-red-600"> · {previewSpecs.length} rows, the limit is {MAX_SPEC_ROWS}</span>
                )}
              </p>
              <SpecsTable specs={previewSpecs} className="mt-1.5 max-h-96 overflow-y-auto" />
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Photos</h2>
            <span className="text-xs text-zinc-500">The first photo is the cover. Photos are shrunk and saved as WebP automatically.</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
            {images.map((src, i) => (
              <div key={src} className="group relative aspect-square overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50">
                <Image src={src} alt="" fill sizes="150px" className="object-contain p-1" />
                {i === 0 && <span className="absolute left-1 top-1 rounded bg-ink-900 px-1.5 py-0.5 text-[10px] font-semibold text-white">Cover</span>}
                <div className="absolute inset-x-1 bottom-1 flex justify-end gap-1 opacity-0 transition group-hover:opacity-100">
                  {i > 0 && (
                    <button
                      type="button"
                      title="Make cover"
                      onClick={() => setImages((prev) => [src, ...prev.filter((x) => x !== src)])}
                      className="rounded-md bg-white p-1 shadow hover:bg-brand-100"
                    >
                      <Star className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    title="Remove"
                    onClick={() => setImages((prev) => prev.filter((x) => x !== src))}
                    className="rounded-md bg-white p-1 text-red-600 shadow hover:bg-red-50"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {images.length < MAX_IMAGES && (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={uploading}
                className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-zinc-300 text-xs font-medium text-zinc-500 transition hover:border-brand-400 hover:text-zinc-800"
              >
                {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
                {uploading ? "Uploading…" : "Add photos"}
              </button>
            )}
          </div>
          <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
          {uploadError && <p className="mt-3 text-sm text-red-600">{uploadError}</p>}
        </Card>
      </div>

      <div className="space-y-6">
        <Card className="space-y-4 p-5">
          <h2 className="font-semibold">Pricing &amp; stock</h2>
          <Field label="Price" required>
            <input name="price" type="number" step="0.01" min="0" required value={price} onChange={(e) => setPrice(e.target.value)} className="input" />
          </Field>
          <Field
            label="Original price (before discount)"
            hint="Optional. Fill in only when it's on sale, e.g. Price 619 and Original price 700 shows $700 crossed out and −12%. Leave empty for no discount."
          >
            <input name="compare_at_price" type="number" step="0.01" min="0" defaultValue={product?.compare_at_price ?? ""} className="input" />
          </Field>
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              name="track_stock"
              checked={trackStock}
              onChange={(e) => setTrackStock(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-brand-500"
            />
            <span>
              <span className="font-medium text-zinc-700">Track quantity in stock</span>
              <span className="mt-0.5 block text-xs text-zinc-500">
                {trackStock
                  ? "Orders take from the quantity, and it shows out of stock at 0."
                  : "No quantity needed. It always shows in stock and can always be ordered."}
              </span>
            </span>
          </label>
          {trackStock && (
            <Field label="Quantity in stock" required>
              <input name="stock" type="number" min="0" step="1" required defaultValue={product?.stock ?? 1} className="input" />
            </Field>
          )}
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              name="requires_deposit"
              checked={requiresDeposit}
              onChange={(e) => setRequiresDeposit(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-brand-500"
            />
            <span>
              <span className="font-medium text-zinc-700">Requires a deposit</span>
              <span className="mt-0.5 block text-xs text-zinc-500">
                {requiresDeposit
                  ? "Customers see the deposit before ordering and pay the rest in cash on delivery."
                  : "Customers pay the full price in cash on delivery."}
              </span>
              {!requiresDeposit && Number(price) >= SUGGEST_DEPOSIT_FROM && (
                <span className="mt-1 block text-xs font-medium text-amber-700">
                  This product is {formatPrice(SUGGEST_DEPOSIT_FROM)} or more. Should it need a deposit?
                </span>
              )}
            </span>
          </label>
          {requiresDeposit && (
            <Field
              label="Deposit"
              hint={deposit > 0 ? `${formatPrice(deposit)} before delivery, ${formatPrice(Number(price) - deposit)} on delivery.` : undefined}
            >
              <select
                name="deposit_percent"
                value={depositPercent}
                onChange={(e) => setDepositPercent(Number(e.target.value))}
                className="input"
              >
                {depositOptions.map((n) => (
                  <option key={n} value={n}>
                    {depositLabel(n)}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </Card>

        <Card className="space-y-4 p-5">
          <h2 className="font-semibold">Organize</h2>
          <Field label="Category">
            <select name="category_id" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="input">
              <option value="">No category</option>
              {categoryTree(categories).map((c) =>
                c.children.length > 0 ? (
                  <optgroup key={c.id} label={c.children_are_brands ? `${c.name} by brand` : c.name}>
                    <option value={c.id}>{c.children_are_brands ? `${c.name} (other brand)` : `${c.name} (general)`}</option>
                    {c.children.map((k) => (
                      <option key={k.id} value={k.id}>
                        {c.name} › {k.name}
                      </option>
                    ))}
                  </optgroup>
                ) : (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ),
              )}
            </select>
          </Field>
          <Field label="Condition">
            <select
              name={addingCondition ? undefined : "condition"}
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="input"
            >
              {conditions.map((c) => (
                <option key={c} value={c}>
                  {conditionLabel(c)}
                </option>
              ))}
              <option value={NEW_CONDITION}>+ Add new condition…</option>
            </select>
          </Field>
          {addingCondition && (
            <Field label="New condition" required hint="Shown on the product and in the shop filter. It stays in this list while a product uses it.">
              <input name="condition" required autoFocus maxLength={MAX_CONDITION_LENGTH} className="input" placeholder="e.g. Open box" />
            </Field>
          )}
          <Checkbox name="active" label="Visible in store" defaultChecked={product?.active ?? true} />
          <Checkbox name="featured" label="Featured on home page" defaultChecked={product?.featured ?? false} />
        </Card>

        {state?.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
        <button type="submit" disabled={pending || uploading} className="btn-primary w-full py-3">
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {product ? "Save changes" : "Create product"}
        </button>
      </div>
    </form>
  );
}

function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-zinc-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

function Checkbox({ name, label, defaultChecked }: { name: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-4 w-4 rounded accent-brand-500" />
      {label}
    </label>
  );
}
