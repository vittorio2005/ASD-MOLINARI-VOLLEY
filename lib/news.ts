import type { GallerySession } from "./gallery";
import { galleryConfigured, gallerySessionHasMfa } from "./gallery";
import type { NewsItem } from "../data/news";
import { NEWS_COVER_MAX_OUTPUT, NEWS_PDF_MAX_BYTES } from "./newsMedia";

// Il sito pubblico usa soltanto la chiave anon/publishable. NIENTE service_role nel browser.
// La pubblicazione e gli upload sono autorizzati dalle policy RLS di Supabase.
const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const newsConfigured = galleryConfigured;
const bucket = "molinari-news";

export type NewsRecord = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  category: string;
  published_at: string | null;
  image_path: string | null;
  attachment_path: string | null;
  published: boolean;
  created_at: string;
};

export type NewsInput = Pick<NewsRecord, "slug" | "title" | "summary" | "body" | "category" | "published_at" | "published">;

async function request<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  if (!newsConfigured) throw new Error("Supabase non è ancora configurato.");
  const headers = new Headers(init.headers);
  headers.set("apikey", anon);
  // Per le richieste pubbliche basta apikey (anche con sb_publishable_...).
  // Solo i redattori inviano il JWT Supabase nel campo Authorization.
  if (token) headers.set("Authorization", "Bearer " + token);
  const result = await fetch(base + path, { ...init, headers, cache: "no-store" });
  if (!result.ok) {
    let details = "";
    try {
      const error = await result.json() as { message?: string; msg?: string; error?: string; error_description?: string };
      details = error.message || error.msg || error.error_description || error.error || "";
    } catch { /* Il servizio potrebbe restituire testo anziche' JSON. */ }
    throw new Error(details || "Operazione non riuscita (HTTP " + result.status + ").");
  }
  if (result.status === 204 || result.status === 205) return null as T;
  const raw = await result.text();
  return (raw ? JSON.parse(raw) : null) as T;
}

function requireEditor(session: GallerySession): string {
  if (!gallerySessionHasMfa(session)) throw new Error("Per modificare i comunicati serve l'autenticazione a due fattori.");
  return session.access_token;
}

export function asNewsItem(item: NewsRecord): NewsItem {
  return {
    id: item.id, slug: item.slug, date: item.published_at ?? "", category: item.category,
    title: item.title, excerpt: item.summary, body: item.body,
    image_path: item.image_path ?? "", pdf_path: item.attachment_path ?? "",
    published: item.published,
  };
}

export async function listNewsPosts(session?: GallerySession): Promise<NewsRecord[]> {
  const filter = session ? "" : "&published=eq.true";
  const token = session ? requireEditor(session) : undefined;
  return request<NewsRecord[]>(
    "/rest/v1/news_posts?select=id,slug,title,summary,body,category,published_at,image_path,attachment_path,published,created_at" +
      filter + "&order=published_at.desc,created_at.desc", {}, token
  );
}

export async function saveNewsPost(input: NewsInput, session: GallerySession, id?: string): Promise<NewsRecord> {
  const token = requireEditor(session);
  const target = id ? "/rest/v1/news_posts?id=eq." + encodeURIComponent(id) : "/rest/v1/news_posts";
  const rows = await request<NewsRecord[]>(target, {
    method: id ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json", "Prefer": "return=representation" },
    body: JSON.stringify(input),
  }, token);
  if (!rows.length) throw new Error("Il comunicato non è stato salvato.");
  return rows[0];
}

export async function setNewsAssets(
  id: string, values: { image_path?: string | null; attachment_path?: string | null },
  session: GallerySession
): Promise<void> {
  await request<unknown>("/rest/v1/news_posts?id=eq." + encodeURIComponent(id), {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values),
  }, requireEditor(session));
}

function storagePath(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/");
}

export async function uploadNewsFile(file: File, id: string, session: GallerySession): Promise<string> {
  const image = file.type === "image/webp" || file.type === "image/jpeg";
  const pdf = file.type === "application/pdf";
  if (!image && !pdf) throw new Error("Carica soltanto immagini JPG/WebP oppure PDF.");
  const maxBytes = pdf ? NEWS_PDF_MAX_BYTES : NEWS_COVER_MAX_OUTPUT;
  if (file.size < 1 || file.size > maxBytes) throw new Error(pdf ? "Il PDF non può superare 25 MB." : "La copertina ottimizzata non può superare 2 MB.");
  const ext = pdf ? "pdf" : file.type === "image/webp" ? "webp" : "jpg";
  const path = id + "/" + crypto.randomUUID() + "." + ext;
  await request<unknown>("/storage/v1/object/" + bucket + "/" + storagePath(path), {
    method: "POST",
    headers: { "Content-Type": file.type, "x-upsert": "false" },
    body: file,
  }, requireEditor(session));
  return path;
}

export async function signedNewsFile(path: string, token?: string): Promise<string> {
  if (!path) return "";
  if (path.startsWith("/") || /^https?:\/\//i.test(path)) return path;
  const signed = await request<{ signedURL?: string; signedUrl?: string }>(
    "/storage/v1/object/sign/" + bucket + "/" + storagePath(path), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expiresIn: 3600 }),
    }, token
  );
  const url = signed.signedURL || signed.signedUrl;
  if (!url) throw new Error("Impossibile creare il collegamento al documento.");
  if (/^https?:\/\//i.test(url)) return url;
  // Supabase restituisce generalmente "/object/sign/...".
  // Senza "/storage/v1" il browser riceve un 404 e la copertina scompare.
  if (url.startsWith("/object/")) return base + "/storage/v1" + url;
  if (url.startsWith("/storage/v1/object/")) return base + url;
  if (url.startsWith("object/")) return base + "/storage/v1/" + url;
  if (url.startsWith("storage/v1/object/")) return base + "/" + url;
  throw new Error("Supabase ha restituito un collegamento firmato non valido.");
}

/**
 * Scarica la copertina di una bozza usando SOLO la sessione redazionale MFA.
 * Il blob e' mostrato tramite un URL temporaneo locale (object URL), revocato
 * dall'interfaccia quando si cambia bozza o si chiude l'editor.
 */
export async function downloadNewsDraftCover(path: string, session: GallerySession): Promise<Blob> {
  const token = requireEditor(session);
  if (!path || path.startsWith("/") || /^https?:\/\//i.test(path)) {
    throw new Error("Percorso della copertina privata non valido.");
  }
  if (!newsConfigured) throw new Error("Supabase non è ancora configurato.");
  const url = base + "/storage/v1/object/authenticated/" + bucket + "/" + storagePath(path);
  const response = await fetch(url, {
    headers: { apikey: anon, Authorization: "Bearer " + token },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("Accesso alla copertina negato (HTTP " + response.status + "). Effettua di nuovo l'accesso con MFA.");
  }
  const blob = await response.blob();
  if (!blob.type.startsWith("image/")) throw new Error("Il file salvato non risulta un'immagine valida.");
  return blob;
}

export async function removeNewsFile(path: string, session: GallerySession): Promise<void> {
  if (!path || path.startsWith("/") || path.startsWith("http")) return;
  await request<unknown>("/storage/v1/object/" + bucket + "/" + storagePath(path), {
    method: "DELETE",
  }, requireEditor(session));
}

export async function deleteNewsPost(post: NewsRecord, session: GallerySession): Promise<void> {
  const token = requireEditor(session);
  // Rende immediatamente privato il contenuto, anche se la pulizia file fallisse.
  await request<unknown>("/rest/v1/news_posts?id=eq." + encodeURIComponent(post.id), {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ published: false }),
  }, token);
  await Promise.all([
    post.image_path ? removeNewsFile(post.image_path, session) : Promise.resolve(),
    post.attachment_path ? removeNewsFile(post.attachment_path, session) : Promise.resolve(),
  ]);
  await request<unknown>("/rest/v1/news_posts?id=eq." + encodeURIComponent(post.id), {
    method: "DELETE",
  }, token);
}
