import React, { useState } from "react";
import { Link } from "wouter";
import { MessageCircle, ThumbsUp, AlertTriangle, Share2, User, ChevronDown, Reply } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RankBadge } from "@/components/RankBadge";
import { CommentInput } from "@/components/CommentInput";
import {
  useComments,
  addComment,
  addReply,
  toggleReaction,
  awardPoints,
  type Comment,
  type RankName,
} from "@/lib/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

interface CommentItemProps {
  comment: Comment;
  reportId: string;
  reportAuthorId: string | null;
  replies: Comment[];
  zone?: string;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "ahora";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

function CommentItem({ comment, reportId, reportAuthorId, replies, zone }: CommentItemProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [showReplyBox, setShowReplyBox] = useState(false);
  const [reacting, setReacting] = useState(false);

  const userReaction = user ? comment.reactedBy[user.uid] : undefined;

  const handleReaction = async (reaction: "confirm" | "dispute" | "share") => {
    if (!user) {
      toast({ title: "Inicia sesión para reaccionar", variant: "destructive" });
      return;
    }
    if (reacting) return;
    setReacting(true);
    try {
      await toggleReaction(reportId, comment.id, user.uid, reaction);
      if (reaction === "confirm" && userReaction !== "confirm") {
        const commentAuthorIsNotReportAuthor = comment.authorId !== reportAuthorId;
        const userIsNotCommentAuthor = user.uid !== comment.authorId;
        if (commentAuthorIsNotReportAuthor && userIsNotCommentAuthor) {
          await awardPoints(user.uid, 5, "comment_confirmed");
        }
      }
    } catch {
      toast({ title: "Error al reaccionar", variant: "destructive" });
    } finally {
      setReacting(false);
    }
  };

  const handleReply = async (text: string, photoUrl: string | null, mentions: string[], commentId: string) => {
    if (!user) return;
    await addReply(reportId, comment.id, {
      authorId: user.uid,
      authorName: user.displayName ?? "Ciudadano",
      authorRank: user.rank ?? "Observador",
      text,
      photoUrl,
      mentions,
      commentId,
    });
    await awardPoints(user.uid, 5, "comment");
    toast({ title: "Respuesta enviada", description: "+5 Puntos Vigía" });
    setShowReplyBox(false);
  };

  return (
    <div className="flex flex-col gap-2" data-testid={`comment-${comment.id}`}>
      <div className="flex items-start gap-3 bg-card/40 border border-border/60 rounded-lg p-3">
        {/* Avatar */}
        <Link href={`/profile/${comment.authorId}`}>
          <div className="w-7 h-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5 hover:border-primary/50 transition-colors cursor-pointer">
            <User className="w-3.5 h-3.5 text-primary/60" />
          </div>
        </Link>

        <div className="flex-1 min-w-0">
          {/* Author header */}
          <div className="flex items-center gap-1.5 flex-wrap mb-1">
            <Link href={`/profile/${comment.authorId}`}>
              <span className="text-xs font-semibold hover:text-primary transition-colors cursor-pointer">
                {comment.authorName}
              </span>
            </Link>
            <RankBadge rank={comment.authorRank as RankName} size="xs" />
            <span className="text-[10px] text-muted-foreground/60 ml-auto">{timeAgo(comment.createdAt)}</span>
          </div>

          {/* Text — parse @mentions */}
          <p className="text-sm text-foreground/90 whitespace-pre-line break-words" data-testid={`comment-text-${comment.id}`}>
            {comment.text.split(/(@\S+)/g).map((part, i) =>
              part.startsWith("@") ? (
                <span key={i} className="text-primary font-medium">{part}</span>
              ) : part
            )}
          </p>

          {/* Photo */}
          {comment.photoUrl && (
            <img
              src={comment.photoUrl}
              alt=""
              className="mt-2 rounded-md max-h-40 object-cover border border-border"
              data-testid={`comment-photo-${comment.id}`}
            />
          )}

          {/* Reaction buttons */}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <button
              onClick={() => void handleReaction("confirm")}
              disabled={reacting}
              className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded transition-colors border ${
                userReaction === "confirm"
                  ? "border-green-500/50 bg-green-900/40 text-green-400"
                  : "border-border/50 hover:border-green-500/40 hover:bg-green-900/20 text-muted-foreground"
              }`}
              data-testid={`btn-confirm-${comment.id}`}
            >
              <ThumbsUp className="w-3 h-3" />
              <span>Confirmar</span>
              {comment.reactions.confirm > 0 && <span className="font-semibold">{comment.reactions.confirm}</span>}
            </button>

            <button
              onClick={() => void handleReaction("dispute")}
              disabled={reacting}
              className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded transition-colors border ${
                userReaction === "dispute"
                  ? "border-yellow-500/50 bg-yellow-900/40 text-yellow-400"
                  : "border-border/50 hover:border-yellow-500/40 hover:bg-yellow-900/20 text-muted-foreground"
              }`}
              data-testid={`btn-dispute-${comment.id}`}
            >
              <AlertTriangle className="w-3 h-3" />
              <span>Disputar</span>
              {comment.reactions.dispute > 0 && <span className="font-semibold">{comment.reactions.dispute}</span>}
            </button>

            <button
              onClick={() => void handleReaction("share")}
              disabled={reacting}
              className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded transition-colors border ${
                userReaction === "share"
                  ? "border-blue-500/50 bg-blue-900/40 text-blue-400"
                  : "border-border/50 hover:border-blue-500/40 hover:bg-blue-900/20 text-muted-foreground"
              }`}
              data-testid={`btn-share-${comment.id}`}
            >
              <Share2 className="w-3 h-3" />
              <span>Compartir</span>
              {comment.reactions.share > 0 && <span className="font-semibold">{comment.reactions.share}</span>}
            </button>

            {user && (
              <button
                onClick={() => setShowReplyBox((v) => !v)}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                data-testid={`btn-reply-${comment.id}`}
              >
                <Reply className="w-3 h-3" />
                Responder
              </button>
            )}
          </div>

          {/* Reply box */}
          {showReplyBox && user && (
            <div className="mt-2 pl-2 border-l-2 border-primary/30">
              <CommentInput
                reportId={reportId}
                zone={zone}
                placeholder={`Responder a ${comment.authorName}...`}
                onSubmit={handleReply}
                autoFocus
                onCancel={() => setShowReplyBox(false)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Replies */}
      {replies.length > 0 && (
        <div className="pl-8 flex flex-col gap-1.5">
          {replies.map((reply) => (
            <div
              key={reply.id}
              className="flex items-start gap-2 bg-card/20 border border-border/30 rounded-lg px-3 py-2"
              data-testid={`reply-${reply.id}`}
            >
              <div className="w-5 h-5 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <User className="w-2.5 h-2.5 text-primary/60" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                  <span className="text-xs font-semibold">{reply.authorName}</span>
                  <RankBadge rank={reply.authorRank as RankName} size="xs" />
                  <span className="text-[10px] text-muted-foreground/60 ml-auto">{timeAgo(reply.createdAt)}</span>
                </div>
                <p className="text-xs text-foreground/90 whitespace-pre-line break-words">
                  {reply.text.split(/(@\S+)/g).map((part, i) =>
                    part.startsWith("@") ? (
                      <span key={i} className="text-primary font-medium">{part}</span>
                    ) : part
                  )}
                </p>
                {reply.photoUrl && (
                  <img src={reply.photoUrl} alt="" className="mt-1.5 rounded max-h-28 object-cover border border-border" />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface CommentsSectionProps {
  reportId: string;
  reportAuthorId: string | null;
  zone?: string;
}

export function CommentsSection({ reportId, reportAuthorId, zone }: CommentsSectionProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { comments, loading, hasMore, loadMore } = useComments(reportId);

  const topLevel = comments.filter((c) => !c.parentId);
  const replies = comments.filter((c) => c.parentId !== null);

  const repliesFor = (commentId: string) =>
    replies.filter((r) => r.parentId === commentId);

  const handleAddComment = async (text: string, photoUrl: string | null, mentions: string[], commentId: string) => {
    if (!user) return;
    await addComment(reportId, {
      authorId: user.uid,
      authorName: user.displayName ?? "Ciudadano",
      authorRank: user.rank ?? "Observador",
      text,
      photoUrl,
      mentions,
      commentId,
    });
    await awardPoints(user.uid, 5, "comment");
    toast({ title: "Comentario enviado", description: "+5 Puntos Vigía" });
  };

  return (
    <section className="mt-8 pt-6 border-t border-border" data-testid="section-comments">
      <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide mb-4">
        <MessageCircle className="w-4 h-4 text-primary" />
        Comentarios de la Comunidad
        {!loading && <span className="text-muted-foreground font-normal text-xs">({topLevel.length})</span>}
      </h2>

      {/* New comment input */}
      {user ? (
        <div className="mb-6 bg-card/30 border border-border/60 rounded-lg p-3" data-testid="new-comment-area">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
              <User className="w-3 h-3 text-primary/60" />
            </div>
            <span className="text-xs font-semibold">{user.displayName}</span>
            <RankBadge rank={(user.rank as RankName) ?? "Observador"} size="xs" />
          </div>
          <CommentInput
            reportId={reportId}
            zone={zone}
            onSubmit={handleAddComment}
            placeholder="Escribe un comentario... (usa @ para mencionar)"
          />
        </div>
      ) : (
        <div className="mb-6 flex items-center gap-3 border border-border/50 rounded-lg p-4 bg-card/20" data-testid="prompt-login-comment">
          <MessageCircle className="w-5 h-5 text-primary/60" />
          <p className="text-sm text-muted-foreground">
            <Link href="/login" className="text-primary hover:underline font-medium">Inicia sesión</Link>
            {" "}para comentar y reaccionar.
          </p>
        </div>
      )}

      {/* Comments list */}
      <div className="flex flex-col gap-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)
        ) : topLevel.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground border border-border/40 rounded-lg" data-testid="text-no-comments">
            <MessageCircle className="w-6 h-6 mx-auto mb-2 text-primary/30" />
            <p className="text-sm">Sé el primero en comentar</p>
          </div>
        ) : (
          topLevel.map((c) => (
            <CommentItem
              key={c.id}
              comment={c}
              reportId={reportId}
              reportAuthorId={reportAuthorId}
              replies={repliesFor(c.id)}
              zone={zone}
            />
          ))
        )}
      </div>

      {/* Load more */}
      {hasMore && (
        <Button
          variant="outline"
          size="sm"
          onClick={loadMore}
          className="w-full mt-4"
          data-testid="button-load-more-comments"
        >
          <ChevronDown className="w-4 h-4 mr-2" />
          Cargar más comentarios
        </Button>
      )}
    </section>
  );
}
