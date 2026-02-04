import { useState, useEffect } from 'react';
import CommentThread from './CommentThread';
import LoadingSpinner from '../common/LoadingSpinner';
import { getPost, createComment } from '../../api/client';

/**
 * Comment Section Component
 * 
 * Displays a post with its threaded comments.
 */
export default function CommentSection({ postId, currentUser, onBack }) {
    const [post, setPost] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [newCommentContent, setNewCommentContent] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetchPost = async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getPost(postId);
            setPost(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPost();
    }, [postId]);

    const handleCreateComment = async (e) => {
        e.preventDefault();
        if (!newCommentContent.trim() || isSubmitting) return;

        setIsSubmitting(true);
        try {
            await createComment(postId, newCommentContent);
            setNewCommentContent('');
            // Refresh to get updated comment tree
            fetchPost();
        } catch (err) {
            setError('Failed to create comment');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCommentAdded = () => {
        // Refresh the post to get updated comment tree
        fetchPost();
    };

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="glass rounded-xl p-6 text-center">
                <p className="text-red-400 mb-4">{error}</p>
                <button
                    onClick={onBack}
                    className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
                >
                    Go Back
                </button>
            </div>
        );
    }

    if (!post) return null;

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
        });
    };

    return (
        <div className="space-y-6">
            {/* Back Button */}
            <button
                onClick={onBack}
                className="flex items-center gap-2 text-slate-400 hover:text-slate-200 transition-colors"
            >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to Feed
            </button>

            {/* Post */}
            <article className="glass rounded-xl p-6">
                <header className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white font-semibold text-lg">
                        {post.author.username.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <h3 className="font-semibold text-slate-100 text-lg">{post.author.username}</h3>
                        <time className="text-sm text-slate-500">{formatDate(post.created_at)}</time>
                    </div>
                </header>
                <p className="text-slate-200 text-lg whitespace-pre-wrap leading-relaxed mb-4">
                    {post.content}
                </p>
                <div className="flex items-center gap-2 text-slate-400">
                    <svg className="w-5 h-5 text-red-400" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                    <span>{post.like_count} likes</span>
                </div>
            </article>

            {/* Comment Form */}
            {currentUser && (
                <form onSubmit={handleCreateComment} className="glass rounded-xl p-6">
                    <h4 className="font-semibold text-slate-200 mb-4">Add a comment</h4>
                    <textarea
                        value={newCommentContent}
                        onChange={(e) => setNewCommentContent(e.target.value)}
                        placeholder="Share your thoughts..."
                        className="w-full bg-slate-800/50 border border-slate-600/50 rounded-lg p-4 text-slate-200 placeholder-slate-500 resize-none focus:outline-none focus:border-primary-500"
                        rows={3}
                    />
                    <div className="flex justify-end mt-4">
                        <button
                            type="submit"
                            disabled={!newCommentContent.trim() || isSubmitting}
                            className="px-6 py-2 bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-500 hover:to-accent-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-medium transition-all"
                        >
                            {isSubmitting ? 'Posting...' : 'Comment'}
                        </button>
                    </div>
                </form>
            )}

            {/* Comments */}
            <section className="space-y-4">
                <h4 className="font-semibold text-slate-200 text-lg">
                    Comments ({post.comments?.length || 0})
                </h4>
                {post.comments && post.comments.length > 0 ? (
                    <div className="space-y-4">
                        {post.comments.map((comment) => (
                            <CommentThread
                                key={comment.id}
                                comment={comment}
                                currentUser={currentUser}
                                postId={postId}
                                onCommentAdded={handleCommentAdded}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="glass-light rounded-xl p-8 text-center">
                        <p className="text-slate-400">No comments yet. Be the first to share your thoughts!</p>
                    </div>
                )}
            </section>
        </div>
    );
}
