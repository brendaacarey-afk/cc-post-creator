import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import clsx from "clsx";
import { Copy, ExternalLink, MessageSquare, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { SignInGate, Spinner } from "@/components/Layout";
import { StatusPill } from "@/components/StatusPill";
import { Media } from "@/components/previews/shared";
import { getFormat } from "@/lib/formats";
import { deletePost, duplicatePost, listMyPosts } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { STATUS_LABEL, type PostStatus, type PostSummary } from "@/lib/types";

const FILTERS: (PostStatus | "all")[] = ["all", "draft", "in_review", "changes_requested", "approved"];

function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function PostCard({ p, onDelete, onDuplicate }: { p: PostSummary; onDelete: () => void; onDuplicate: () => void }) {
  const f = getFormat(p.format);
  const [menu, setMenu] = useState(false);
  return (
    <div className="card group relative overflow-hidden">
      <Link to={`/edit/${p.id}`} className="block">
        <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-oat-100">
          <div className="h-full overflow-hidden" style={{ aspectRatio: String(f.ratio), maxWidth: "100%" }}>
            <Media slide={p.cover ?? undefined} />
          </div>
          <div className="absolute left-3 top-3">
            <StatusPill status={p.status} className="shadow-sm" />
          </div>
          {p.slideCount > 1 && (
            <span className="absolute right-3 top-3 rounded-full bg-ink-950/80 px-2 py-0.5 text-[11px] font-bold text-cream-50">
              {p.slideCount} slides
            </span>
          )}
        </div>
        <div className="p-4">
          <div className="truncate font-bold">{p.title || p.clientName || (p.handle ? `@${p.handle.replace(/^@/, "")}` : "Untitled mockup")}</div>
          <div className="mt-0.5 flex items-center gap-2 text-sm text-ink-600">
            <span className="truncate">{f.name}</span>
            <span aria-hidden>·</span>
            <span className="shrink-0">{ago(p.updatedAt)}</span>
            {p.openComments > 0 && (
              <span className="ml-auto inline-flex shrink-0 items-center gap-1 font-semibold text-[#9a3c12]">
                <MessageSquare size={13} /> {p.openComments}
              </span>
            )}
          </div>
        </div>
      </Link>
      <div className="absolute bottom-[68px] right-3">
        <button
          type="button"
          aria-label="Post actions"
          onClick={() => setMenu((m) => !m)}
          className="rounded-full bg-paper/95 p-1.5 shadow opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
        >
          <MoreHorizontal size={16} />
        </button>
        {menu && (
          <div className="absolute bottom-9 right-0 z-10 w-44 overflow-hidden rounded-[10px] border border-ink-200 bg-paper py-1 text-sm shadow-[var(--shadow-card-lg)]" onMouseLeave={() => setMenu(false)}>
            <Link to={`/edit/${p.id}`} className="flex items-center gap-2 px-3 py-2 hover:bg-cream-50">
              <Pencil size={14} /> Edit
            </Link>
            <a href={`/p/${p.id}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-2 hover:bg-cream-50">
              <ExternalLink size={14} /> Client view
            </a>
            <button type="button" onClick={onDuplicate} className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-cream-50">
              <Copy size={14} /> Duplicate
            </button>
            <button type="button" onClick={onDelete} className="flex w-full items-center gap-2 px-3 py-2 text-left text-[#9a3c12] hover:bg-cream-50">
              <Trash2 size={14} /> Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function MyPosts() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [posts, setPosts] = useState<PostSummary[] | null>(null);
  const [filter, setFilter] = useState<PostStatus | "all">("all");
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<PostSummary | null>(null);

  useEffect(() => {
    if (!user) return;
    listMyPosts()
      .then(setPosts)
      .catch(() => setError("Couldn't load your posts."));
  }, [user]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (posts ?? []).filter(
      (p) =>
        (filter === "all" || p.status === filter) &&
        (!term || [p.title, p.clientName, p.handle].some((s) => s.toLowerCase().includes(term))),
    );
  }, [posts, filter, q]);

  if (user === undefined) return <Spinner />;
  if (user === null) return <SignInGate action="see your posts" />;

  return (
    <div className="mx-auto max-w-[1280px] px-5 pb-24 pt-12 sm:px-8">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <div className="eyebrow">Library</div>
          <h1 className="mt-2 text-[clamp(30px,3.4vw,44px)] font-black leading-[1.05] tracking-[-0.02em]">My posts</h1>
        </div>
        <Link to="/" className="btn btn-primary ml-auto">
          New mockup →
        </Link>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={clsx(
              "rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors",
              filter === f ? "bg-ink-950 text-cream-50" : "bg-paper text-ink-600 hover:text-ink-950",
            )}
          >
            {f === "all" ? "All" : STATUS_LABEL[f]}
            {posts && f !== "all" && <span className="ml-1.5 opacity-70">{posts.filter((p) => p.status === f).length}</span>}
          </button>
        ))}
        <input className="field ml-auto w-full sm:w-64" placeholder="Search client, handle, name" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {error && <p className="mt-6 font-semibold text-[#9a3c12]">{error}</p>}
      {!posts && !error && <Spinner label="Loading posts" />}
      {posts && posts.length === 0 && (
        <div className="card mt-8 p-10 text-center">
          <h2 className="text-xl font-bold">No mockups yet</h2>
          <p className="mt-2 text-ink-600">Build one and send it to a client for review.</p>
          <Link to="/" className="btn btn-primary mt-6">
            Start a mockup →
          </Link>
        </div>
      )}
      {posts && posts.length > 0 && shown.length === 0 && <p className="mt-10 text-ink-600">Nothing matches that filter.</p>}

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {shown.map((p) => (
          <PostCard
            key={p.id}
            p={p}
            onDelete={() => setConfirm(p)}
            onDuplicate={async () => {
              const id = await duplicatePost(p.id);
              navigate(`/edit/${id}`);
            }}
          />
        ))}
      </div>

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/40 p-4">
          <div className="card w-full max-w-sm p-6">
            <h2 className="text-lg font-bold">Delete this mockup?</h2>
            <p className="mt-2 text-sm text-ink-600">
              “{confirm.title || confirm.clientName || "Untitled mockup"}” and its client feedback will be removed, and the review link will stop working. This can't be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirm(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-dark btn-sm"
                onClick={async () => {
                  await deletePost(confirm.id).catch(() => setError("Couldn't delete that post."));
                  setPosts((list) => (list ?? []).filter((x) => x.id !== confirm.id));
                  setConfirm(null);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
