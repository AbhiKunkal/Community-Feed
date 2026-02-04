"""
Leaderboard service — computes 24-hour karma rankings.

All karma is derived from KarmaTransaction records; no denormalized
counters are stored on User. This keeps data consistent under concurrent writes.
"""
from datetime import timedelta
from django.utils import timezone
from django.db.models import Sum
from django.db.models.functions import Coalesce
from django.core.cache import cache
from django.conf import settings
from apps.users.models import User
from .models import KarmaTransaction


def get_leaderboard(top_n=5, window_hours=24):
    """
    Return the top N users by karma earned in the last `window_hours`.
    Results are cached to avoid hitting the DB on every request.
    """
    cache_key = f'leaderboard:top{top_n}:window{window_hours}'
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    cutoff = timezone.now() - timedelta(hours=window_hours)

    # list() forces evaluation — QuerySets can't be pickled for caching
    result = list(User.objects.filter(
        karma_transactions__created_at__gte=cutoff
    ).annotate(
        daily_karma=Coalesce(Sum('karma_transactions__points'), 0)
    ).order_by('-daily_karma')[:top_n])

    ttl = getattr(settings, 'LEADERBOARD_CACHE_TTL', 60)
    cache.set(cache_key, result, ttl)

    return result


def get_user_karma(user_id, window_hours=24):
    """
    Get karma earned by a specific user in the time window.
    
    Args:
        user_id: ID of the user
        window_hours: Time window in hours (default: 24)
    
    Returns:
        int: Total karma earned in the window
    """
    cutoff = timezone.now() - timedelta(hours=window_hours)
    
    result = KarmaTransaction.objects.filter(
        user_id=user_id,
        created_at__gte=cutoff
    ).aggregate(
        total=Coalesce(Sum('points'), 0)
    )
    
    return result['total']


def get_user_total_karma(user_id):
    """
    Get all-time karma for a user.
    
    Note: This is NOT used for leaderboard (which is 24h only).
    Provided for user profile display.
    """
    result = KarmaTransaction.objects.filter(
        user_id=user_id
    ).aggregate(
        total=Coalesce(Sum('points'), 0)
    )
    
    return result['total']
