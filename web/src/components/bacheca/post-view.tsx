"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { Window, WindowBar } from "@/components/ui/card";
import { Avatar } from "@/components/chrome/avatar";
import { CategoryBadge } from "@/components/ui/badge";
import { LikeButton } from "./like-button";
import { CommentList } from "./comment-list";
import { SondaggioBox } from "./sondaggio-box";
import { ShareButton } from "./share-button";
import { AttendeesDialog } from "./attendees-dialog";
import { patchSavedPost, removeSavedPost } from "./feed-cache";
import { Skeleton } from "@/components/ui/skeleton";
import { Linkify } from "@/components/ui/linkify";
import { NotFoundContent } from "@/components/not-found-content";
import { relativeTime } from "@/lib/time";
import { api, ApiError } from "@/lib/api";
import { useRealtime } from "@/providers/realtime";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";
import { useGoBack } from "@/lib/use-go-back";
import type { Comment, LikeState, PollOption, PostDetail, RsvpState } from "@/lib/types";

/** A single post with its thread, on its own page (/post/<id>). */
export function PostView({ postId }: { postId: string }) {
  const router = useRouter();
  const goBack = useGoBack();
  const [attendeesPostId, setAttendeesPostId] = React.useState<string | null>(null);
  const { user } = useAuth();
  const { t, lang } = useI18n();
  const [detail, setDetail] = React.useState<PostDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [missing, setMissing] = React.useState(false);

  // The post page always opens at the top, whatever the previous page's scroll.
  React.useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [postId]);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setMissing(false);
    api
      .getPost(postId)
      .then((d) => {
        if (!cancelled) setDetail(d);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) setMissing(true);
        else setError(err instanceof Error ? err.message : t("postDetail.loadError"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [postId, t]);

  React.useEffect(() => {
    if (!detail) return;
    patchSavedPost(detail.id, detail);
  }, [detail]);

  function leave() {
    removeSavedPost(postId);
    router.replace("/");
  }

  // Live updates for the post on this page.
  useRealtime((event) => {
    const myId = user?.id ?? -1;
    switch (event.type) {
      case "post.like":
        if (event.data.post_id === postId) {
          setDetail((d) => (d ? { ...d, like_count: event.data.like_count } : d));
        }
        break;
      case "post.updated":
        if (event.data.id === postId) {
          const incoming = event.data;
          setDetail((d) =>
            d
              ? {
                  ...d,
                  ...incoming,
                  comments: d.comments,
                  liked_by_me: d.liked_by_me,
                  is_mine: incoming.author.id === myId,
                }
              : d,
          );
        }
        break;
      case "post.deleted":
        if (event.data.id === postId) leave();
        break;
      case "post.poll_vote":
        if (event.data.post_id === postId) {
          const counts = new Map(event.data.options.map((o) => [o.id, o.vote_count]));
          setDetail((d) =>
            d
              ? {
                  ...d,
                  poll_options: d.poll_options.map((o) => ({
                    ...o,
                    vote_count: counts.get(o.id) ?? o.vote_count,
                  })),
                }
              : d,
          );
        }
        break;
      case "post.rsvp":
        if (event.data.post_id === postId) {
          setDetail((d) =>
            d ? { ...d, rsvp_count: event.data.rsvp_count, rsvp_full: event.data.rsvp_full } : d,
          );
        }
        break;
      case "comment.created":
        if (event.data.post_id === postId) {
          const incoming = event.data;
          setDetail((d) => {
            if (!d) return d;
            if (d.comments.some((c) => c.id === incoming.comment.id)) {
              return { ...d, comment_count: incoming.comment_count };
            }
            const c: Comment = {
              ...incoming.comment,
              is_mine: incoming.comment.author.id === myId,
            };
            return { ...d, comments: [...d.comments, c], comment_count: incoming.comment_count };
          });
        }
        break;
      case "comment.deleted":
        if (event.data.post_id === postId) {
          const incoming = event.data;
          setDetail((d) =>
            d
              ? {
                  ...d,
                  comments: d.comments.filter((c) => c.id !== incoming.comment_id),
                  comment_count: incoming.comment_count,
                }
              : d,
          );
        }
        break;
    }
  });

  function handleLike(state: LikeState) {
    if (!detail) return;
    setDetail({ ...detail, liked_by_me: state.liked, like_count: state.like_count });
  }

  function handleRsvp(state: RsvpState) {
    if (!detail) return;
    setDetail({
      ...detail,
      joined_by_me: state.joined,
      rsvp_count: state.rsvp_count,
      rsvp_full: state.rsvp_full,
    });
  }

  function handlePoll(options: PollOption[]) {
    if (!detail) return;
    setDetail({ ...detail, poll_options: options });
  }

  function handleAddComment(comment: Comment) {
    if (!detail) return;
    setDetail({
      ...detail,
      comments: [...detail.comments, comment],
      comment_count: detail.comment_count + 1,
    });
  }

  function handleDeleteComment(commentId: string) {
    if (!detail) return;
    setDetail({
      ...detail,
      comments: detail.comments.filter((c) => c.id !== commentId),
      comment_count: Math.max(0, detail.comment_count - 1),
    });
  }

  if (missing) return <NotFoundContent variant="post" />;

  return (
    <section className="flex w-full flex-col gap-4">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex w-fit items-center gap-1 font-mono text-xs text-[var(--text-muted)] hover:text-[var(--text)] compact:hidden"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> {t("profile.back")}
      </button>

      <Window className="retro-shadow">
        <WindowBar title={t("postDetail.bar")} />
        <div className="p-4 sm:p-5">
          {loading && (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-6 w-1/3" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          )}
          {error && (
            <p className="font-mono text-sm text-[var(--primary)]" role="alert">
              {error}
            </p>
          )}
          {detail && !loading && (
            <div className="flex flex-col gap-4">
              <header className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Avatar user={detail.author} />
                  <div>
                    <Link
                      href={`/u/${detail.author.login}`}
                      className="font-mono text-sm font-bold hover:underline"
                    >
                      @{detail.author.login}
                    </Link>
                    <div className="font-mono text-[11px] text-[var(--text-muted)]">
                      {relativeTime(detail.created_at, lang)}
                    </div>
                  </div>
                </div>
                <CategoryBadge category={detail.category} />
              </header>

              {detail.title && <h1 className="font-display text-xl font-bold">{detail.title}</h1>}
              {detail.content && (
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                  <Linkify>{detail.content}</Linkify>
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <LikeButton
                  postId={detail.id}
                  liked={detail.liked_by_me}
                  count={detail.like_count}
                  onChange={handleLike}
                />
                <ShareButton postId={detail.id} size="md" />
              </div>

              {detail.post_type === "sondaggio" && (
                <SondaggioBox
                  post={detail}
                  onRsvpChange={(_id, state) => handleRsvp(state)}
                  onPollChange={(_id, options) => handlePoll(options)}
                  onOpenAttendees={(id) => setAttendeesPostId(id)}
                />
              )}
            </div>
          )}
        </div>
      </Window>

      {detail && !loading && (
        <Window className="retro-shadow">
          <WindowBar title={t("comments.title", { n: detail.comments.length })} />
          <div className="p-4 sm:p-5">
            <CommentList
              postId={detail.id}
              comments={detail.comments}
              onAdd={handleAddComment}
              onDelete={handleDeleteComment}
            />
          </div>
        </Window>
      )}

      <AttendeesDialog
        postId={attendeesPostId}
        onOpenChange={(open) => !open && setAttendeesPostId(null)}
      />
    </section>
  );
}
