import { useState, useEffect } from 'react';
import PostCard from './PostCard';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorMessage from '../common/ErrorMessage';
import { getPosts, createPost } from '../../api/client';

/**
 * Community Feed Component
 */
export default function Feed({ onPostClick, currentUser }) {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [newPostContent, setNewPostContent] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetchPosts = async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getPosts();
            setPosts(data.results || data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPosts();
    }, []);

    const handleCreatePost = async (e) => {
        e.preventDefault();
        if (!newPostContent.trim() || isSubmitting) return;

        setIsSubmitting(true);
        try {
            const newPost = await createPost(newPostContent);
            // Add the new post to the top of the list
            setPosts(prev => [{
                ...newPost,
                author: currentUser,
                like_count: 0,
                user_has_liked: false,
            }, ...prev]);
            setNewPostContent('');
        } catch (err) {
            setError('Failed to create post');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleLikeUpdate = (postId, result) => {
        setPosts(prev => prev.map(post =>
            post.id === postId
                ? { ...post, like_count: result.like_count, user_has_liked: result.user_has_liked }
                : post
        ));
    };

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    if (error) {
        return <ErrorMessage message={error} onRetry={fetchPosts} />;
    }

    return (
        <div className="space-y-6">
            {/* Create Post Form */}
            {currentUser && (
                <form onSubmit={handleCreatePost} className="glass rounded-xl p-6">
                    <div className="flex gap-4">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white font-semibold flex-shrink-0">
                            {currentUser.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1">
                            <textarea
                                value={newPostContent}
                                onChange={(e) => setNewPostContent(e.target.value)}
                                placeholder="What's on your mind?"
                                className="w-full bg-transparent border-none outline-none resize-none text-slate-200 placeholder-slate-500 text-lg"
                                rows={3}
                            />
                        </div>
                    </div>
                    <div className="flex justify-end mt-4 pt-4 border-t border-slate-700/50">
                        <button
                            type="submit"
                            disabled={!newPostContent.trim() || isSubmitting}
                            className="px-6 py-2 bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-500 hover:to-accent-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-medium transition-all btn-glow"
                        >
                            {isSubmitting ? 'Posting...' : 'Post'}
                        </button>
                    </div>
                </form>
            )}

            {/* Posts List */}
            {posts.length === 0 ? (
                <div className="glass rounded-xl p-12 text-center">
                    <p className="text-slate-400 text-lg">No posts yet. Be the first to share!</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {posts.map((post) => (
                        <PostCard
                            key={post.id}
                            post={post}
                            currentUser={currentUser}
                            onPostClick={onPostClick}
                            onLikeUpdate={handleLikeUpdate}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
