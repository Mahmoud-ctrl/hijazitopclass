"use client";
import { categoryPath } from "@/lib/categories";
import { ArrowDown, ArrowUp, ExternalLink, FolderTree, ImagePlus, Loader2, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, useTransition } from "react";
import { deleteCategory, moveCategory, saveCategory } from "@/app/admin/actions";
import { CategoryIcon } from "@/components/store/icons";
import { compressImage } from "@/lib/compress-image";
import { friendlyUploadError } from "@/lib/errors";
import { browserClient } from "@/lib/supabase/browser";

const BUCKET = "product-images";
const MAX_BYTES = 5 * 1024 * 1024;

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parent_id: string | null;
  /** What the store shows: the uploaded photo, else the standard one. */
  image: string | null;
  /** Photo uploaded in Admin, if any. */
  customImage: string | null;
  /** Bundled photo from /public/images, used when nothing is uploaded. */
  defaultImage: string | null;
  products: number;
  /** Its subcategories are brands (Laptops -> HP, Asus...). */
  childrenAreBrands: boolean;
  children: AdminCategory[];
};

type Editing = { category?: AdminCategory; parentId: string | null } | null;

export function CategoryManager({ tree }: { tree: AdminCategory[] }) {
  const [editing, setEditing] = useState<Editing>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const notify = (msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2500);
  };

  const subCount = tree.reduce((n, c) => n + c.children.length, 0);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Categories</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {tree.length} {tree.length === 1 ? "category" : "categories"}
            {subCount > 0 && ` · ${subCount} ${subCount === 1 ? "subcategory" : "subcategories"}`} · shown in the store menu in this order.
          </p>
        </div>
        <button type="button" onClick={() => setEditing({ parentId: null })} className="btn-primary">
          <Plus className="h-4 w-4" /> New category
        </button>
      </div>

      {tree.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center">
          <FolderTree className="mx-auto h-8 w-8 text-zinc-300" />
          <p className="mt-3 font-semibold">No categories yet</p>
          <p className="mt-1 text-sm text-zinc-500">Add your first one, like “Laptops” or “Monitors”.</p>
          <button type="button" onClick={() => setEditing({ parentId: null })} className="btn-primary mt-5">
            <Plus className="h-4 w-4" /> New category
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {tree.map((c, i) => (
            <section key={c.id} className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
              <Row
                category={c}
                first={i === 0}
                last={i === tree.length - 1}
                onEdit={() => setEditing({ category: c, parentId: null })}
                onAddSub={() => setEditing({ parentId: c.id })}
              />
              {c.children.length > 0 && (
                <ul className="border-t border-zinc-100 bg-zinc-50/60 py-1.5">
                  {c.children.map((k, j) => (
                    <li key={k.id} className="pl-6 sm:pl-10">
                      <Row
                        category={k}
                        sub
                        first={j === 0}
                        last={j === c.children.length - 1}
                        onEdit={() => setEditing({ category: k, parentId: c.id })}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      <CategoryDialog
        editing={editing}
        parents={tree}
        onClose={() => setEditing(null)}
        onDone={(msg) => {
          setEditing(null);
          notify(msg);
        }}
      />

      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink-950 px-5 py-2.5 text-sm font-semibold text-white shadow-xl transition ${
          toast ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
        }`}
      >
        {toast}
      </div>
    </>
  );
}

function Row({
  category: c,
  sub,
  first,
  last,
  onEdit,
  onAddSub,
}: {
  category: AdminCategory;
  sub?: boolean;
  first: boolean;
  last: boolean;
  onEdit: () => void;
  onAddSub?: () => void;
}) {
  const [moving, start] = useTransition();
  // A main category's badge counts its subcategories' products too.
  const total = c.products + c.children.reduce((n, k) => n + k.products, 0);
  const move = (dir: "up" | "down") => {
    const fd = new FormData();
    fd.set("id", c.id);
    fd.set("dir", dir);
    start(() => moveCategory(fd));
  };

  return (
    <div className={`group flex items-center gap-3 sm:gap-4 ${sub ? "py-2 pr-3 sm:pr-4" : "p-3 sm:p-4"}`}>
      <span
        className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-ink-950 text-brand-400 ${
          sub ? "h-9 w-9 rounded-lg" : "h-12 w-12 rounded-xl"
        }`}
      >
        {c.image ? (
          <Image src={c.image} alt="" fill sizes="48px" className="object-cover" />
        ) : (
          <CategoryIcon slug={c.slug} className={sub ? "h-4 w-4" : "h-5 w-5"} />
        )}
      </span>

      <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-left">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className={`font-semibold text-zinc-900 ${sub ? "text-sm" : ""}`}>{c.name}</span>
          {c.childrenAreBrands && (
            <span className="rounded-full bg-brand-400/20 px-2 py-0.5 text-[11px] font-semibold text-brand-700">Brands</span>
          )}
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              total > 0 ? "bg-zinc-100 text-zinc-600" : "bg-amber-50 text-amber-700"
            }`}
          >
            {total > 0 ? `${total} ${total === 1 ? "product" : "products"}` : "Empty"}
          </span>
        </span>
        <span className="mt-0.5 block truncate text-xs text-zinc-500">
          {c.description || <span className="italic text-zinc-400">No description</span>}
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-1">
        <div className="flex items-center rounded-full ring-1 ring-zinc-200">
          <IconButton label={`Move ${c.name} up`} onClick={() => move("up")} disabled={first || moving}>
            <ArrowUp className="h-4 w-4" />
          </IconButton>
          <IconButton label={`Move ${c.name} down`} onClick={() => move("down")} disabled={last || moving}>
            {moving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowDown className="h-4 w-4" />}
          </IconButton>
        </div>
        <a
          href={categoryPath(c.slug)}
          target="_blank"
          rel="noreferrer"
          aria-label={`View ${c.name} in the store`}
          title="View in store"
          className="hidden h-9 w-9 items-center justify-center rounded-full text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 sm:flex"
        >
          <ExternalLink className="h-4 w-4" />
        </a>
        {onAddSub && (
          <button
            type="button"
            onClick={onAddSub}
            title={c.childrenAreBrands ? "Add a brand" : "Add subcategory"}
            className="hidden h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 md:flex"
          >
            <Plus className="h-4 w-4" /> {c.childrenAreBrands ? "Add brand" : "Add sub"}
          </button>
        )}
        <button
          type="button"
          onClick={onEdit}
          className="flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-zinc-700 ring-1 ring-zinc-200 transition hover:bg-zinc-100"
        >
          <Pencil className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Edit</span>
        </button>
      </div>
    </div>
  );
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 disabled:pointer-events-none disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function CategoryDialog({
  editing,
  parents,
  onClose,
  onDone,
}: {
  editing: Editing;
  parents: AdminCategory[];
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (editing && !d.open) d.showModal();
    if (!editing && d.open) d.close();
  }, [editing]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-3xl bg-white p-0 shadow-2xl backdrop:bg-ink-950/50 backdrop:backdrop-blur-sm"
    >
      {editing && (
        <CategoryForm
          key={editing.category?.id ?? `new-${editing.parentId}`}
          editing={editing}
          parents={parents}
          onClose={onClose}
          onDone={onDone}
        />
      )}
    </dialog>
  );
}

function CategoryForm({
  editing,
  parents,
  onClose,
  onDone,
}: {
  editing: NonNullable<Editing>;
  parents: AdminCategory[];
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const c = editing.category;
  const [name, setName] = useState(c?.name ?? "");
  const [description, setDescription] = useState(c?.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();
  const [photo, setPhoto] = useState<string | null>(c?.customImage ?? null);
  const [photoChanged, setPhotoChanged] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const preview = photo ?? c?.defaultImage ?? null;

  const upload = async (picked: File | undefined) => {
    if (!picked) return;
    if (!picked.type.startsWith("image/")) return setError("Pick an image file (JPG, PNG or WebP).");
    setError(null);
    setUploading(true);
    // Shrunk and turned into WebP first, so big phone photos fit under the limit.
    const file = await compressImage(picked);
    if (file.size > MAX_BYTES) {
      setUploading(false);
      return setError("That photo is still larger than 5 MB after shrinking it.");
    }
    const supabase = browserClient();
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `categories/${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, { cacheControl: "31536000", contentType: file.type });
    setUploading(false);
    if (fileInput.current) fileInput.current.value = "";
    if (upErr) return setError(friendlyUploadError(upErr, picked.name));
    setPhoto(supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
    setPhotoChanged(true);
  };

  const total = c ? c.products + c.children.reduce((n, k) => n + k.products, 0) : 0;
  const hasChildren = (c?.children.length ?? 0) > 0;
  const [parentId, setParentId] = useState(editing.parentId ?? "");
  const [brands, setBrands] = useState(c?.childrenAreBrands ?? false);
  const parent = parents.find((p) => p.id === parentId);
  const brandMode = parent?.childrenAreBrands ?? false;
  const startParent = parents.find((p) => p.id === editing.parentId);
  const title = c
    ? `Edit ${c.name}`
    : startParent
      ? `New ${startParent.childrenAreBrands ? "brand" : "subcategory"} in ${startParent.name}`
      : "New category";

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (photoChanged) fd.set("image_url", photo ?? "");
    if (!parentId && brands !== (c?.childrenAreBrands ?? false)) fd.set("children_are_brands", brands ? "1" : "0");
    setError(null);
    startSave(async () => {
      const res = await saveCategory(null, fd);
      if (res?.error) setError(res.error);
      else onDone(c ? `${name} saved` : `${name} added`);
    });
  };

  const remove = () => {
    if (!c) return;
    const extra = [
      c.products > 0 && `its ${c.products} ${c.products === 1 ? "product stays" : "products stay"} in the store without a category`,
      hasChildren && `its ${c.children.length} subcategories become main categories`,
    ].filter(Boolean);
    if (!window.confirm(`Delete “${c.name}”?${extra.length ? `\n\nAfter deleting, ${extra.join(" and ")}.` : ""}`)) return;
    const fd = new FormData();
    fd.set("id", c.id);
    startDelete(async () => {
      await deleteCategory(fd);
      onDone(`${c.name} deleted`);
    });
  };

  return (
    <form onSubmit={submit}>
      <div className="flex items-start justify-between gap-4 border-b border-zinc-100 px-6 py-5">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight">{title}</h2>
          {c && (
            <p className="mt-0.5 text-sm text-zinc-500">
              {total} {total === 1 ? "product" : "products"}
              {hasChildren && ` · ${c.children.length} subcategories`}
            </p>
          )}
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-5 px-6 py-5">
        {c && <input type="hidden" name="id" value={c.id} />}

        <div>
          <span className="mb-1.5 block text-sm font-semibold text-zinc-800">Photo</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
              aria-label={preview ? "Replace photo" : "Upload photo"}
              className="group relative flex h-24 w-36 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-zinc-100 text-zinc-400 ring-1 ring-zinc-200 transition hover:ring-zinc-400"
            >
              {preview ? (
                <>
                  <Image src={preview} alt="" fill sizes="144px" className="object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-ink-950/50 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100">
                    Replace
                  </span>
                </>
              ) : (
                <ImagePlus className="h-6 w-6" />
              )}
              {uploading && (
                <span className="absolute inset-0 flex items-center justify-center bg-white/70">
                  <Loader2 className="h-5 w-5 animate-spin text-zinc-700" />
                </span>
              )}
            </button>
            <div className="min-w-0 text-sm">
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={uploading}
                className="font-semibold text-zinc-900 underline-offset-2 hover:underline disabled:opacity-50"
              >
                {uploading ? "Uploading…" : preview ? "Upload a new photo" : "Upload a photo"}
              </button>
              <p className="mt-0.5 text-xs text-zinc-500">
                {photo ? "Your photo" : preview ? "Using the standard photo" : "No photo yet, the category icon is shown"} · JPG, PNG or WebP, shrunk and saved as WebP automatically.
                Wide photos look best.
              </p>
              {photo && (
                <button
                  type="button"
                  onClick={() => {
                    setPhoto(null);
                    setPhotoChanged(true);
                  }}
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-zinc-600 hover:text-red-600"
                >
                  {c?.defaultImage ? <RotateCcw className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                  {c?.defaultImage ? "Go back to the standard photo" : "Remove photo"}
                </button>
              )}
            </div>
          </div>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
        </div>

        <Field label="Name" htmlFor="cat-name">
          <input
            id="cat-name"
            name="name"
            required
            minLength={2}
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={brandMode ? "e.g. HP" : "e.g. Gaming Laptops"}
            className="input"
          />
        </Field>

        <Field
          label="Shows in"
          htmlFor="cat-parent"
          hint={hasChildren ? "This category has subcategories, so it has to stay a main category." : undefined}
        >
          <select
            id="cat-parent"
            name="parent_id"
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            disabled={hasChildren}
            className="input"
          >
            <option value="">Main menu (its own category)</option>
            {parents
              .filter((p) => p.id !== c?.id)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  Inside {p.name}
                </option>
              ))}
          </select>
          {hasChildren && <input type="hidden" name="parent_id" value="" />}
          {brandMode && (
            <p className="mt-1.5 text-xs text-zinc-500">
              {parent?.name} lists brands, so products you put here get <span className="font-semibold">{name.trim() || "this name"}</span> as their brand.
            </p>
          )}
        </Field>

        {!parentId && (
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-zinc-50 px-4 py-3">
            <input
              type="checkbox"
              checked={brands}
              onChange={(e) => setBrands(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-ink-950"
            />
            <span>
              <span className="block text-sm font-semibold text-zinc-800">Its subcategories are brands</span>
              <span className="mt-0.5 block text-xs text-zinc-500">
                For example Laptops → HP, Asus, Lenovo. When you add a product to one of them, its brand is filled in for you.
              </span>
            </span>
          </label>
        )}

        <Field label="Description" htmlFor="cat-desc" hint={`One short line shown in the menu · ${description.length}/120`} optional>
          <textarea
            id="cat-desc"
            name="description"
            rows={2}
            maxLength={120}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Work, study and gaming laptops"
            className="input resize-none"
          />
        </Field>

        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-zinc-100 px-6 py-4">
        {c ? (
          <button
            type="button"
            onClick={remove}
            disabled={deleting || saving}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
          >
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Delete
          </button>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-2">
          <button type="button" onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <button type="submit" disabled={saving || deleting || uploading || name.trim().length < 2} className="btn-primary">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {c ? "Save changes" : "Add category"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  optional,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline gap-2 text-sm font-semibold text-zinc-800">
        {label}
        {optional && <span className="text-xs font-normal text-zinc-400">Optional</span>}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}
