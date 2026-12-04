import type { Post, PostCategory } from "@/lib/types";

export type PostPatch = Partial<Post>;

export interface FeedSnapshot {
  userId: number;
  posts: Post[];
  categories: Set<PostCategory>;
  sondaggiOnly: boolean;
  search: string;
  q: string;
  cursor: number | null;
  hasMore: boolean;
  scrollY: number;
}

// The feed as it was left to open a post, tied to that history entry: only going
// back to it restores it, a fresh visit to the Bacheca reloads.
let saved: { key: number; snapshot: FeedSnapshot } | null = null;

export function saveFeed(snapshot: FeedSnapshot) {
  const key = Date.now();
  saved = { key, snapshot };
  window.history.replaceState({ ...window.history.state, feedKey: key }, "");
}

export function restoreFeed(userId: number | undefined): FeedSnapshot | null {
  if (typeof window === "undefined" || !saved) return null;
  if (window.history.state?.feedKey !== saved.key) return null;
  return saved.snapshot.userId === userId ? saved.snapshot : null;
}

/** Carry what happened on the post page back to the saved feed. */
export function patchSavedPost(id: number, patch: PostPatch) {
  if (!saved) return;
  const posts = saved.snapshot.posts.map((p) => (p.id === id ? { ...p, ...patch } : p));
  saved.snapshot = { ...saved.snapshot, posts };
}

export function removeSavedPost(id: number) {
  if (!saved) return;
  const posts = saved.snapshot.posts.filter((p) => p.id !== id);
  saved.snapshot = { ...saved.snapshot, posts };
}
