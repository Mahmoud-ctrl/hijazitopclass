/**
 * Plain-language messages for database and storage errors. The raw error is logged
 * for debugging; people only ever see what went wrong and what to do about it.
 */

type DbError = { message: string; code?: string };

// A missing column means a setup step in Supabase hasn't been done yet.
const MIGRATIONS: [RegExp, string][] = [
  [/deposit/, "supabase/007-deposits.sql"],
  [/track_stock/, "supabase/005-optional-stock.sql"],
  [/children_are_brands/, "supabase/004-brand-subcategories.sql"],
  [/image_url/, "supabase/003-category-images.sql"],
  [/parent_id/, "supabase/002-computer-parts.sql"],
];

const isNetwork = (m: string) => /fetch failed|network|timed? ?out|ECONN|ENOTFOUND/i.test(m);
const isPermission = (e: DbError) => e.code === "42501" || /row-level security|permission denied|JWT/i.test(e.message);

/** For a failed insert/update. `what` is the thing being saved, e.g. "the product". */
export function friendlyDbError(error: DbError, what: string, where: string): string {
  console.error(where, error.code, error.message);
  const m = error.message;

  if (error.code === "PGRST204" || error.code === "42703") {
    const sql = MIGRATIONS.find(([re]) => re.test(m))?.[1];
    return sql
      ? `The database needs a quick update first: open Supabase → SQL Editor, run ${sql}, then save again.`
      : `The database is missing something this page needs, so ${what} wasn't saved. Ask your developer to check the Supabase setup.`;
  }
  // The old rule that only allowed new, used and refurbished is still there.
  if (error.code === "23514" && /products_condition_check/.test(m))
    return `To use your own conditions the database needs a quick update first: open Supabase → SQL Editor, run supabase/006-custom-conditions.sql, then save again.`;
  if (isNetwork(m)) return `Couldn't reach the database, so ${what} wasn't saved. Check your internet connection and try again.`;
  if (isPermission(error)) return `You've been signed out or don't have admin access, so ${what} wasn't saved. Sign in again and retry.`;
  if (error.code === "23505") return `Something with the same name or link already exists. Change the name a little and save again.`;
  if (error.code === "23503") return `The category you picked no longer exists. Refresh the page and pick another one.`;
  if (error.code === "23514" || error.code === "22P02" || error.code === "22003")
    return `One of the values isn't allowed (for example a negative or far too large number). Check the fields and save again.`;
  return `Something went wrong, so ${what} wasn't saved. Please try again in a moment.`;
}

/** For a failed photo upload to Supabase Storage. */
export function friendlyUploadError(error: { message: string }, fileName: string): string {
  console.error("upload", fileName, error.message);
  const m = error.message;
  if (/exceeded|too large|payload/i.test(m)) return `${fileName} is too big to upload. Try a smaller photo.`;
  if (/mime|content type|not supported/i.test(m)) return `${fileName} isn't a supported photo type. Use JPG, PNG or WebP.`;
  if (isNetwork(m)) return `Couldn't upload ${fileName}. Check your internet connection and try again.`;
  if (/row-level security|unauthorized|forbidden|JWT|403/i.test(m)) return `You've been signed out, so ${fileName} wasn't uploaded. Sign in again and retry.`;
  return `Couldn't upload ${fileName}. Please try again.`;
}
