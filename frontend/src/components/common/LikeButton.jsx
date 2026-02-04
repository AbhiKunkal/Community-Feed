import { useState, useEffect } from 'react';

/**
 * Like Button Component with optimistic updates
 */
export default function LikeButton({
    liked,
    likeCount,
    onToggle,
    disabled = false,
    size = 'md'
}) {
    const [isAnimating, setIsAnimating] = useState(false);
    const [optimisticLiked, setOptimisticLiked] = useState(liked);
    const [optimisticCount, setOptimisticCount] = useState(likeCount);

    // Sync with props when they change (e.g., from server response)
    useEffect(() => {
        setOptimisticLiked(liked);
        setOptimisticCount(likeCount);
    }, [liked, likeCount]);

    const handleClick = async () => {
        if (disabled) return;

        // Optimistic update
        setIsAnimating(true);
        const wasLiked = optimisticLiked;
        setOptimisticLiked(!wasLiked);
        setOptimisticCount(wasLiked ? optimisticCount - 1 : optimisticCount + 1);

        try {
            const result = await onToggle();
            // Use server response to update state
            if (result) {
                setOptimisticLiked(result.user_has_liked);
                setOptimisticCount(result.like_count);
            }
        } catch (error) {
            // Revert on error
            setOptimisticLiked(wasLiked);
            setOptimisticCount(likeCount);
        }

        setTimeout(() => setIsAnimating(false), 300);
    };

    const sizeClasses = {
        sm: 'text-sm gap-1',
        md: 'text-base gap-2',
        lg: 'text-lg gap-2',
    };

    const iconSizes = {
        sm: 'w-4 h-4',
        md: 'w-5 h-5',
        lg: 'w-6 h-6',
    };

    return (
        <button
            onClick={handleClick}
            disabled={disabled}
            className={`
        like-btn flex items-center ${sizeClasses[size]}
        ${optimisticLiked ? 'text-red-500' : 'text-slate-400 hover:text-red-400'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        ${isAnimating ? 'scale-110' : ''}
        transition-all duration-200
      `}
            aria-label={optimisticLiked ? 'Unlike' : 'Like'}
        >
            <svg
                className={`${iconSizes[size]} ${isAnimating ? 'animate-pulse' : ''}`}
                fill={optimisticLiked ? 'currentColor' : 'none'}
                stroke="currentColor"
                viewBox="0 0 24 24"
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                />
            </svg>
            <span className="font-medium">{optimisticCount}</span>
        </button>
    );
}
