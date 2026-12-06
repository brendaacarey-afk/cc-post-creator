import { get, set, del, keys } from "idb-keyval";
import { supabase } from "./supabase";
import { uid } from "./ids";
import { isFormatId } from "./formats";
import type { Feedback, FeedbackKind, Post, PostDraft, PostStatus, PostSummary, Slide } from "./types";

/* ------------------------------------------------------------------ */
/* Row mapping (Supabase)                                              */
/* ------------------------------------------------------------------ */

interface PostRow {
  id: string;
  user_id?: string;
  format: string;
  title: string | null;
  client_name: string | null;
  handle: string | null;
  avatar_url: string | null;
  location: string | null;
  caption: string | null;
  headline: string | null;
  description: string | null;
  cta: string | null;
  objective: string | null;
  campaign: string | null;
  visual_notes: string | null;
  show_campaign_info: boolean | null;
  slides: Slide[] | null;
  status: PostStatus;
  created_at: string;
  updated_at: string;
  open_comments?: number;
}

function fromRow(r: PostRow): Post {
  return {
    id: r.id,
    format: isFormatId(r.format) ? r.format : "ig_carousel",
    title: r.title ?? "",
    clientName: r.client_name ?? "",
    handle: r.handle ?? "",
    avatarUrl: r.avatar_url,
    location: r.location ?? "",
    caption: r.caption ?? "",
    headline: r.headline ?? "",
    description: r.description ?? "",
    cta: r.cta ?? "",
    objective: r.objective ?? "",
    campaign: r.campaign ?? "",
    visualNotes: r.visual_notes ?? "",
    showCampaignInfo: !!r.show_campaign_info,
    slides: Array.isArray(r.slides) ? r.slides : [],
    status: r.status ?? "draft",
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function toRow(d: PostDraft) {
  return {
    format: d.format,
    title: d.title.slice(0, 200),
    client_name: d.clientName.slice(0, 200),
    handle: d.handle.slice(0, 100),
    avatar_url: d.avatarUrl,
    location: d.location.slice(0, 200),
    caption: d.caption.slice(0, 4000),
    headline: d.headline.slice(0, 200),
    description: d.description.slice(0, 300),
    cta: d.cta.slice(0, 40),
    objective: d.objective.slice(0, 120),
    campaign: d.campaign.slice(0, 200),
    visual_notes: d.visualNotes.slice(0, 2000),
    show_campaign_info: d.showCampaignInfo,
    slides: d.slides.map(({ id, url, kind, name }) => ({ id, url, kind, name })),
  };
}

function summarize(p: Post, openComments = 0): PostSummary {
  return {
    id: p.id,
    format: p.format,
    title: p.title,
    clientName: p.clientName,
    handle: p.handle,
    status: p.status,
    cover: p.slides[0] ?? null,
    slideCount: p.slides.length,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    openComments,
  };
}

function isLocalUrl(u: string | null | undefined): u is string {
  return !!u && (u.startsWith("blob:") || u.startsWith("data:"));
}

function extFor(blob: Blob): string {
  const t = blob.type;
  if (t.includes("png")) return "png";
  if (t.includes("webp")) return "webp";
  if (t.includes("gif")) return "gif";
  if (t.includes("mp4")) return "mp4";
  if (t.includes("webm")) return "webm";
  if (t.includes("quicktime")) return "mov";
  return "jpg";
}

async function uploadMedia(userId: string, postId: string, name: string, src: string): Promise<string> {
  const blob = await fetch(src).then((r) => r.blob());
  const path = `${userId}/${postId}/${name}-${uid().slice(0, 8)}.${extFor(blob)}`;
  const { error } = await supabase!.storage.from("post-creator-media").upload(path, blob, {
    contentType: blob.type || undefined,
    upsert: false,
  });
  if (error) throw error;
  return supabase!.storage.from("post-creator-media").getPublicUrl(path).data.publicUrl;
}

/* ------------------------------------------------------------------ */
/* Local demo mode (IndexedDB)                                         */
/* ------------------------------------------------------------------ */

const LP = "post:";
const LF = "feedback:";

async function blobToDataUrl(src: string): Promise<string> {
  if (src.startsWith("data:")) return src;
  const blob = await fetch(src).then((r) => r.blob());
  return await new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result as string);
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(blob);
  });
}

async function localAll(): Promise<Post[]> {
  const ks = (await keys()).filter((k) => String(k).startsWith(LP));
  const posts = await Promise.all(ks.map((k) => get<Post>(k)));
  return posts.filter((p): p is Post => !!p);
}

async function localFeedback(postId: string): Promise<Feedback[]> {
  return (await get<Feedback[]>(LF + postId)) ?? [];
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export async function savePost(draft: PostDraft, existingId?: string): Promise<string> {
  const id = existingId ?? uid();
  const now = new Date().toISOString();

  if (!supabase) {
    const prev = existingId ? await get<Post>(LP + existingId) : undefined;
    const slides = await Promise.all(draft.slides.map(async (s) => ({ ...s, url: await blobToDataUrl(s.url) })));
    const avatarUrl = draft.avatarUrl ? await blobToDataUrl(draft.avatarUrl) : null;
    const post: Post = {
      ...draft,
      slides,
      avatarUrl,
      id,
      status: prev?.status ?? "draft",
      createdAt: prev?.createdAt ?? now,
      updatedAt: now,
    };
    await set(LP + id, post);
    return id;
  }

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Sign in to save.");
  const userId = auth.user.id;

  const slides: Slide[] = [];
  for (let i = 0; i < draft.slides.length; i++) {
    const s = draft.slides[i];
    const url = isLocalUrl(s.url) ? await uploadMedia(userId, id, `slide-${String(i + 1).padStart(2, "0")}`, s.url) : s.url;
    slides.push({ ...s, url });
  }
  const avatarUrl = isLocalUrl(draft.avatarUrl) ? await uploadMedia(userId, id, "avatar", draft.avatarUrl) : draft.avatarUrl;
  const row = { ...toRow({ ...draft, slides, avatarUrl }), updated_at: now };

  if (existingId) {
    const { error } = await supabase.from("pc_posts").update(row).eq("id", id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("pc_posts").insert({ ...row, id, user_id: userId, created_at: now });
    if (error) throw error;
  }
  return id;
}

/** Owner view: full post for editing. */
export async function loadPost(id: string): Promise<Post | null> {
  if (!supabase) return (await get<Post>(LP + id)) ?? null;
  const { data, error } = await supabase.from("pc_posts").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? fromRow(data as PostRow) : null;
}

/** Client view: anyone with the link. Internal notes are stripped unless shared. */
export async function loadSharedPost(id: string): Promise<Post | null> {
  if (!supabase) return loadPost(id);
  const { data, error } = await supabase.rpc("pc_get_shared_post", { p_id: id });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  return row ? fromRow(row as PostRow) : null;
}

export async function listMyPosts(): Promise<PostSummary[]> {
  if (!supabase) {
    const posts = await localAll();
    const out = await Promise.all(
      posts.map(async (p) => summarize(p, (await localFeedback(p.id)).filter((f) => f.kind !== "approve" && !f.resolved).length)),
    );
    return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  // One shared library for the whole team (access is limited to CC OS admin and team roles).
  const { data, error } = await supabase.from("pc_posts_with_counts").select("*").order("updated_at", { ascending: false });
  if (error) throw error;
  return (data as PostRow[]).map((r) => summarize(fromRow(r), r.open_comments ?? 0));
}

export async function deletePost(id: string): Promise<void> {
  if (!supabase) {
    await del(LP + id);
    await del(LF + id);
    return;
  }
  const { error } = await supabase.from("pc_posts").delete().eq("id", id);
  if (error) throw error;
}

export async function duplicatePost(id: string): Promise<string> {
  const p = await loadPost(id);
  if (!p) throw new Error("Post not found.");
  const { id: _id, status: _s, createdAt: _c, updatedAt: _u, ...draft } = p;
  return savePost({ ...draft, title: draft.title ? `${draft.title} (copy)` : "Copy" });
}

export async function setStatus(id: string, status: PostStatus): Promise<void> {
  if (!supabase) {
    const p = await get<Post>(LP + id);
    if (p) await set(LP + id, { ...p, status, updatedAt: new Date().toISOString() });
    return;
  }
  const { error } = await supabase.from("pc_posts").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}

export async function listFeedback(postId: string): Promise<Feedback[]> {
  if (!supabase) return localFeedback(postId);
  const { data, error } = await supabase.rpc("pc_get_post_feedback", { p_id: postId });
  if (error) throw error;
  return ((data as Record<string, unknown>[]) ?? []).map((r) => ({
    id: r.id as string,
    postId: r.post_id as string,
    slideIndex: (r.slide_index as number | null) ?? null,
    authorName: (r.author_name as string) ?? "",
    body: (r.body as string) ?? "",
    kind: r.kind as FeedbackKind,
    createdAt: r.created_at as string,
    resolved: !!r.resolved,
  }));
}

export async function submitFeedback(input: {
  postId: string;
  slideIndex: number | null;
  authorName: string;
  body: string;
  kind: FeedbackKind;
}): Promise<void> {
  const authorName = input.authorName.trim().slice(0, 80) || "Client";
  const body = input.body.trim().slice(0, 2000);
  if (!supabase) {
    const list = await localFeedback(input.postId);
    list.push({
      id: uid(),
      postId: input.postId,
      slideIndex: input.slideIndex,
      authorName,
      body,
      kind: input.kind,
      createdAt: new Date().toISOString(),
      resolved: false,
    });
    await set(LF + input.postId, list);
    if (input.kind === "approve") await setStatus(input.postId, "approved");
    if (input.kind === "changes") await setStatus(input.postId, "changes_requested");
    return;
  }
  const { error } = await supabase.rpc("pc_submit_feedback", {
    p_post_id: input.postId,
    p_slide_index: input.slideIndex,
    p_author_name: authorName,
    p_body: body,
    p_kind: input.kind,
  });
  if (error) throw error;
}

export async function resolveFeedback(postId: string, feedbackId: string, resolved: boolean): Promise<void> {
  if (!supabase) {
    const list = await localFeedback(postId);
    await set(
      LF + postId,
      list.map((f) => (f.id === feedbackId ? { ...f, resolved } : f)),
    );
    return;
  }
  const { error } = await supabase.from("pc_post_feedback").update({ resolved }).eq("id", feedbackId);
  if (error) throw error;
}

/* ------------------------------------------------------------------ */
/* AI copy                                                             */
/* ------------------------------------------------------------------ */

export interface CopyVariant {
  angle: string;
  primary: string;
  headline: string;
  description: string;
  cta: string;
}

export async function generateCopy(input: {
  brief: string;
  format: string;
  clientName?: string;
}): Promise<CopyVariant[]> {
  if (!supabase) {
    throw new Error("AI copy needs the CC OS sign-in. It is off in local demo mode.");
  }
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Sign in again to use AI copy.");
  const res = await fetch("/api/generate-copy", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
  });
  const body = await res.json().catch(() => ({}));
  if (res.status === 429) throw new Error("Too many requests. Wait a moment and try again.");
  if (!res.ok) throw new Error(body?.error ? String(body.error) : "Couldn't generate copy. Try again.");
  return (body?.variants ?? []) as CopyVariant[];
}
