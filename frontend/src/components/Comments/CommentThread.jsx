import { useState } from 'react';
import LikeButton from '../common/LikeButton';
import { toggleCommentLike, createComment } from '../../api/client';

/**
 * Recursive Comment Thread Component
 * 
 * Renders a comment and all its replies recursively.
 * This handles unlimited nesting depth.
 */
export default function CommentThread({
    comment,
    depth = 0,
    currentUser,
    postId,
    onCommentAdded
}) {
    const [showReplyForm, setShowReplyForm] = useState(false);
    const [replyContent, setReplyContent] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [localLikeCount, setLocalLikeCount] = useState(comment.like_count);
    const [localUserLiked, setLocalUserLiked] = useState(comment.user_has_liked);

    const handleLike = async () => {
        const result = await toggleCommentLike(comment.id);
        setLocalLikeCount(result.like_count);
        setLocalUserLiked(result.user_has_liked);
        return result;
    };

    const handleReply = async (e) => {
        e.preventDefault();
        if (!replyContent.trim() || isSubmitting) return;

        setIsSubmitting(true);
        try {
            const newComment = await createComment(postId, replyContent, comment.id);
            // Notify parent to refresh comments
            if (onCommentAdded) {
                onCommentAdded(newComment);
            }
            setReplyContent('');
            setShowReplyForm(false);
        } catch (error) {
            console.error('Failed to create reply:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);

        if (diffMins < 1) return 'just now';
        if (diffMins < 60) return `${diffMins}m`;
        if (diffHours < 24) return `${diffHours}h`;
        return date.toLocaleDateString();
    };

    // Limit visual nesting to prevent excessive indentation
    const maxVisualDepth = 6;
    const visualDepth = Math.min(depth, maxVisualDepth);

    return (
        <div className={`${depth > 0 ? 'ml-6 pl-4 border-l-2 border-slate-700/50' : ''}`}>
            <div className="glass-light rounded-lg p-4 mb-3 animate-fade-in">
                {/* Comment Header */}
                <div className="flex items-center gap-2 mb-2">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-600 to-accent-600 flex items-center justify-center text-white text-xs font-semibold">
                        {comment.author.username.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-medium text-slate-200 text-sm">
                        {comment.author.username}
                    </span>
                    <span className="text-slate-500 text-xs">
                        · {formatDate(comment.created_at)}
                    </span>
                </div>

                {/* Comment Content */}
                <p className="text-slate-300 text-sm whitespace-pre-wrap mb-3">
                    {comment.content}
                </p>

                {/* Comment Actions */}
                <div className="flex items-center gap-4">
                    <LikeButton
                        liked={localUserLiked}
                        likeCount={localLikeCount}
                        onToggle={handleLike}
                        size="sm"
                        disabled={!currentUser}
                    />
                    {currentUser && (
                        <button
                            onClick={() => setShowReplyForm(!showReplyForm)}
                            className="text-sm text-slate-400 hover:text-primary-400 transition-colors"
                        >
                            Reply
                        </button>
                    )}
                </div>

                {/* Reply Form */}
                {showReplyForm && (
                    <form onSubmit={handleReply} className="mt-3 pt-3 border-t border-slate-700/50">
                        <textarea
                            value={replyContent}
                            onChange={(e) => setReplyContent(e.target.value)}
                            placeholder="Write a reply..."
                            className="w-full bg-slate-800/50 border border-slate-600/50 rounded-lg p-3 text-sm text-slate-200 placeholder-slate-500 resize-none focus:outline-none focus:border-primary-500"
                            rows={2}
                            autoFocus
                        />
                        <div className="flex justify-end gap-2 mt-2">
                            <button
                                type="button"
                                onClick={() => setShowReplyForm(false)}
                                className="px-3 py-1.5 text-sm text-slate-400 hover:text-slate-300 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={!replyContent.trim() || isSubmitting}
                                className="px-4 py-1.5 text-sm bg-primary-600 hover:bg-primary-500 disabled:opacity-50 rounded-lg transition-colors"
                            >
                                {isSubmitting ? 'Replying...' : 'Reply'}
                            </button>
                        </div>
                    </form>
                )}
            </div>

            {/* Nested Replies */}
            {comment.replies && comment.replies.length > 0 && (
                <div className="space-y-2">
                    {comment.replies.map((reply) => (
                        <CommentThread
                            key={reply.id}
                            comment={reply}
                            depth={depth + 1}
                            currentUser={currentUser}
                            postId={postId}
                            onCommentAdded={onCommentAdded}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
