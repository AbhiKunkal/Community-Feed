import LikeButton from '../common/LikeButton';
import { togglePostLike } from '../../api/client';

/**
 * Post Card Component
 */
export default function PostCard({ post, currentUser, onPostClick, onLikeUpdate }) {
    const handleLike = async () => {
        const result = await togglePostLike(post.id);
        if (onLikeUpdate) {
            onLikeUpdate(post.id, result);
        }
        return result;
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;
        return date.toLocaleDateString();
    };

    // Can't like own posts, and must be logged in
    const isOwnPost = currentUser && post.author.id === currentUser.id;
    const canLike = currentUser && !isOwnPost;

    return (
        <article
            className="glass rounded-xl p-6 card-hover animate-fade-in cursor-pointer"
            onClick={() => onPostClick && onPostClick(post.id)}
        >
            {/* Author Header */}
            <header className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white font-semibold">
                    {post.author.username.charAt(0).toUpperCase()}
                </div>
                <div>
                    <h3 className="font-semibold text-slate-100">{post.author.username}</h3>
                    <time className="text-xs text-slate-500">{formatDate(post.created_at)}</time>
                </div>
            </header>

            {/* Content */}
            <p className="text-slate-200 mb-4 whitespace-pre-wrap leading-relaxed">
                {post.content}
            </p>

            {/* Actions */}
            <footer
                className="flex items-center gap-6 pt-4 border-t border-slate-700/50"
                onClick={(e) => e.stopPropagation()}
            >
                <LikeButton
                    liked={post.user_has_liked}
                    likeCount={post.like_count}
                    onToggle={handleLike}
                    disabled={!canLike}
                />
                <button className="flex items-center gap-2 text-slate-400 hover:text-primary-400 transition-colors">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                        />
                    </svg>
                    <span className="font-medium">Comments</span>
                </button>
            </footer>
        </article>
    );
}
