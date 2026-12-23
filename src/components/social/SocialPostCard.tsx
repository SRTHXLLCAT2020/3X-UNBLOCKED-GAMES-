import { useState, type FormEvent } from 'react';
import {
  Flag,
  Heart,
  MessageCircle,
  Send,
  Share2,
  ShieldBan,
  Trash2,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import { SocialAvatar } from './SocialAvatar';
import type { SocialComment, SocialPost } from './types';

function formatRelative(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function SocialPostCard({
  post,
  myUserId,
  isOnline,
  onLikeToggle,
  onDelete,
  onFollowToggle,
  onBlockUser,
  onViewProfile,
}: {
  post: SocialPost;
  myUserId: number;
  isOnline?: boolean;
  onLikeToggle: (postId: number) => void;
  onDelete: (postId: number) => void;
  onFollowToggle: (userId: number, currentlyFollowing: boolean) => void;
  onBlockUser: (userId: number) => void;
  onViewProfile: (username: string) => void;
}) {
  const isMine = post.author.id === myUserId;
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<SocialComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentCount, setCommentCount] = useState(post.commentsCount);
  const [copied, setCopied] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportNotice, setReportNotice] = useState('');

  const loadComments = async () => {
    if (commentsOpen) {
      setCommentsOpen(false);
      return;
    }
    setCommentsOpen(true);
    setLoadingComments(true);
    try {
      const res = await authFetch(`/api/social/posts/${post.id}/comments`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.comments)) {
        setComments(data.comments);
      }
    } finally {
      setLoadingComments(false);
    }
  };

  const submitComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      const res = await authFetch(`/api/social/posts/${post.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: commentText.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.comment) {
        setComments((prev) => [...prev, data.comment]);
        setCommentCount((c) => c + 1);
        setCommentText('');
      }
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleShare = async () => {
    const shareText = `${post.author.displayName} (@${post.author.username}): ${post.content}`.slice(0, 200);
    if (navigator.share) {
      try {
        await navigator.share({ title: '3X SOCIAL Post', text: shareText, url: window.location.href });
        return;
      } catch {
        // user canceled
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText}\n${window.location.href}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const submitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    const res = await authFetch('/api/social/report', {
      method: 'POST',
      body: JSON.stringify({
        targetUserId: post.author.id,
        postId: post.id,
        reason: reportReason.trim(),
      }),
    });
    if (res.ok) {
      setReportNotice('Report submitted.');
      setReportReason('');
      setTimeout(() => {
        setReporting(false);
        setReportNotice('');
      }, 1400);
    }
  };

  return (
    <article className="rounded-2xl bg-[#0B0F1E] border border-white/10 p-4 sm:p-5 space-y-3.5">
      <header className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onViewProfile(post.author.username)}
          className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
        >
          <SocialAvatar
            src={post.author.avatarUrl}
            name={post.author.displayName}
            size={42}
            online={isOnline}
          />
          <div className="min-w-0">
            <p className="font-display font-bold text-sm text-white truncate hover:text-[#38BDF8]">
              {post.author.displayName}
            </p>
            <p className="text-xs text-[#94A3B8] truncate">
              @{post.author.username} · {formatRelative(post.createdAt)}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isMine && (
            <>
              <button
                type="button"
                onClick={() => onFollowToggle(post.author.id, Boolean(post.author.isFollowing))}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  post.author.isFollowing
                    ? 'bg-white/10 text-[#CBD5E1] hover:bg-white/15'
                    : 'bg-[#3B82F6] text-white hover:bg-[#2563EB]'
                }`}
              >
                {post.author.isFollowing ? 'Following' : 'Follow'}
              </button>
              <button
                type="button"
                onClick={() => setReporting((r) => !r)}
                title="Report post"
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#FBBF24] hover:bg-white/5 cursor-pointer"
                aria-label="Report post"
              >
                <Flag className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onBlockUser(post.author.id)}
                title="Block user"
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#EF4444] hover:bg-white/5 cursor-pointer"
                aria-label="Block user"
              >
                <ShieldBan className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {isMine && (
            <button
              type="button"
              onClick={() => onDelete(post.id)}
              title="Delete post"
              className="p-1.5 rounded-lg text-[#64748B] hover:text-[#EF4444] hover:bg-white/5 cursor-pointer"
              aria-label="Delete post"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {post.content && (
        <p className="text-sm text-[#E2E8F0] whitespace-pre-wrap break-words leading-relaxed">
          {post.content}
        </p>
      )}

      {post.mediaUrl && post.mediaType === 'image' && (
        <div className="rounded-xl overflow-hidden border border-white/10 bg-[#07090F]">
          <img
            src={post.mediaUrl}
            alt="Post attachment"
            className="w-full max-h-[480px] object-cover"
          />
        </div>
      )}

      {post.mediaUrl && post.mediaType === 'video' && (
        <div className="rounded-xl overflow-hidden border border-white/10 bg-[#07090F]">
          <video
            src={post.mediaUrl}
            controls
            preload="metadata"
            className="w-full max-h-[480px]"
          />
        </div>
      )}

      {reporting && (
        <form onSubmit={submitReport} className="rounded-xl bg-[#07090F] border border-white/10 p-3 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Reason for reporting this post..."
            maxLength={300}
            className="flex-1 bg-transparent text-xs text-white placeholder:text-[#64748B] outline-none"
          />
          <div className="flex items-center gap-2">
            {reportNotice && <span className="text-[11px] text-[#34D399]">{reportNotice}</span>}
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-[#EF4444] text-white text-xs font-semibold cursor-pointer"
            >
              Submit Report
            </button>
          </div>
        </form>
      )}

      <footer className="flex items-center gap-5 pt-2 border-t border-white/8 text-xs font-semibold text-[#94A3B8]">
        <button
          type="button"
          onClick={() => onLikeToggle(post.id)}
          className={`inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
            post.likedByMe ? 'text-[#EC4899]' : 'hover:text-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${post.likedByMe ? 'fill-[#EC4899]' : ''}`} />
          <span className="tabular-nums">{post.likesCount}</span>
        </button>

        <button
          type="button"
          onClick={loadComments}
          className="inline-flex items-center gap-1.5 hover:text-[#38BDF8] cursor-pointer transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span className="tabular-nums">{commentCount}</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 hover:text-[#A855F7] cursor-pointer transition-colors"
        >
          <Share2 className="w-4 h-4" />
          {copied ? 'Copied' : 'Share'}
        </button>
      </footer>

      {commentsOpen && (
        <div className="pt-3 border-t border-white/8 space-y-3">
          {loadingComments ? (
            <p className="text-xs text-[#64748B]">Loading comments...</p>
          ) : comments.length === 0 ? (
            <p className="text-xs text-[#64748B]">No comments yet. Start the conversation.</p>
          ) : (
            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {comments.map((c) => (
                <div key={c.id} className="flex items-start gap-2.5">
                  <SocialAvatar src={c.author.avatarUrl} name={c.author.displayName} size={28} />
                  <div className="rounded-xl bg-white/5 px-3 py-2 flex-1 min-w-0">
                    <p className="text-[11px] font-bold text-white">
                      {c.author.displayName}{' '}
                      <span className="font-normal text-[#64748B]">@{c.author.username}</span>
                    </p>
                    <p className="text-xs text-[#CBD5E1] break-words">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={submitComment} className="flex items-center gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment..."
              maxLength={500}
              className="flex-1 px-3 py-2 rounded-xl bg-[#07090F] border border-white/10 focus:border-[#38BDF8] text-xs text-white outline-none"
            />
            <button
              type="submit"
              disabled={!commentText.trim() || submittingComment}
              className="p-2 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 text-white cursor-pointer"
              aria-label="Send comment"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
