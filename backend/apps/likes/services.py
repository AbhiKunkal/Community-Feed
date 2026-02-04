"""
Like toggle operations with concurrency safety.

Uses SELECT FOR UPDATE + atomic transactions to handle race conditions.
DB constraints prevent duplicate likes; IntegrityError is caught as fallback.
"""
from django.db import transaction, IntegrityError
from .models import Like
from apps.leaderboard.models import KarmaTransaction


def toggle_post_like(user, post):
    """Toggle like on a post. Returns (action, success) tuple."""
    with transaction.atomic():
        # Lock the row to prevent concurrent toggle race
        existing_like = Like.objects.select_for_update().filter(
            user=user,
            post=post
        ).first()
        
        if existing_like:
            # Already liked → unlike
            KarmaTransaction.objects.filter(
                user=post.author,
                source_type='post_like',
                source_id=existing_like.id
            ).delete()
            existing_like.delete()
            return ('unliked', True)
        
        try:
            like = Like.objects.create(user=user, post=post)
            
            # +5 karma for post likes (except self-likes)
            if post.author != user:
                KarmaTransaction.objects.create(
                    user=post.author,
                    points=5,
                    source_type='post_like',
                    source_id=like.id
                )
            
            return ('liked', True)
        
        except IntegrityError:
            # Concurrent request beat us to it
            return ('error', False)


def toggle_comment_like(user, comment):
    """Toggle like on a comment. Returns (action, success) tuple."""
    with transaction.atomic():
        existing_like = Like.objects.select_for_update().filter(
            user=user,
            comment=comment
        ).first()
        
        if existing_like:
            KarmaTransaction.objects.filter(
                user=comment.author,
                source_type='comment_like',
                source_id=existing_like.id
            ).delete()
            existing_like.delete()
            return ('unliked', True)
        
        try:
            like = Like.objects.create(user=user, comment=comment)
            
            # +1 karma for comment likes (except self-likes)
            if comment.author != user:
                KarmaTransaction.objects.create(
                    user=comment.author,
                    points=1,
                    source_type='comment_like',
                    source_id=like.id
                )
            
            return ('liked', True)
        
        except IntegrityError:
            return ('error', False)
