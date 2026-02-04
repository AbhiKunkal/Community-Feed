"""
Tests for leaderboard functionality.

These tests verify:
1. Correct karma aggregation
2. 24-hour time window filtering
3. Proper ranking order
"""
from datetime import timedelta
from django.test import TestCase
from django.utils import timezone
from django.core.cache import cache
from apps.users.models import User
from apps.posts.models import Post
from apps.likes.models import Like
from apps.leaderboard.models import KarmaTransaction
from apps.leaderboard.services import get_leaderboard, get_user_karma


class LeaderboardServiceTest(TestCase):
    """Test the leaderboard aggregation logic."""
    
    def setUp(self):
        """Create test users and sample data."""
        # Clear cache to prevent test interference
        cache.clear()
        
        self.user1 = User.objects.create_user('alice', 'alice@test.com', 'password123')
        self.user2 = User.objects.create_user('bob', 'bob@test.com', 'password123')
        self.user3 = User.objects.create_user('charlie', 'charlie@test.com', 'password123')
        self.user4 = User.objects.create_user('diana', 'diana@test.com', 'password123')
        
        # Create a post for karma generation
        self.post = Post.objects.create(author=self.user1, content='Test post')
    
    def _create_karma(self, user, points, source_id, hours_ago=0):
        """Helper to create karma transactions with specific timestamps."""
        transaction = KarmaTransaction.objects.create(
            user=user, points=points, source_type='post_like', source_id=source_id
        )
        if hours_ago > 0:
            # Use update() to bypass auto_now_add
            created_at = timezone.now() - timedelta(hours=hours_ago)
            KarmaTransaction.objects.filter(pk=transaction.pk).update(created_at=created_at)
        return transaction

    def test_leaderboard_ranking_order(self):
        """Top karma earners should appear first."""
        # Give users different karma amounts (all recent)
        self._create_karma(self.user1, 50, 1)
        self._create_karma(self.user2, 30, 2)
        self._create_karma(self.user3, 40, 3)
        
        leaderboard = list(get_leaderboard(top_n=5))
        
        # Should be ordered: user1 (50), user3 (40), user2 (30)
        self.assertEqual(len(leaderboard), 3)
        self.assertEqual(leaderboard[0].id, self.user1.id)
        self.assertEqual(leaderboard[0].daily_karma, 50)
        self.assertEqual(leaderboard[1].id, self.user3.id)
        self.assertEqual(leaderboard[1].daily_karma, 40)
        self.assertEqual(leaderboard[2].id, self.user2.id)
        self.assertEqual(leaderboard[2].daily_karma, 30)
    
    def test_only_recent_karma_counted(self):
        """Only karma from last 24 hours should be counted."""
        # Karma earned 23 hours ago (should count)
        self._create_karma(self.user1, 10, 1, hours_ago=23)
        
        # Karma earned 25 hours ago (should NOT count)
        self._create_karma(self.user1, 100, 2, hours_ago=25)
        
        # Karma earned now (should count)
        self._create_karma(self.user1, 5, 3, hours_ago=0)
        
        daily_karma = get_user_karma(self.user1.id, window_hours=24)
        
        # Only 10 + 5 = 15 (not the 100 from 25h ago)
        self.assertEqual(daily_karma, 15)
    
    def test_users_with_no_recent_karma_excluded(self):
        """Users with no karma in 24h should not appear on leaderboard."""
        # user1 has recent karma
        self._create_karma(self.user1, 20, 1, hours_ago=0)
        
        # user2 has old karma only
        self._create_karma(self.user2, 50, 2, hours_ago=48)
        
        leaderboard = list(get_leaderboard(top_n=5))
        
        # Only user1 should appear
        self.assertEqual(len(leaderboard), 1)
        self.assertEqual(leaderboard[0].id, self.user1.id)
    
    def test_top_n_limit(self):
        """Leaderboard should return at most top_n users."""
        # Create karma for 4 users
        for i, user in enumerate([self.user1, self.user2, self.user3, self.user4]):
            self._create_karma(user, (i + 1) * 10, i)
        
        # Request only top 2
        leaderboard = list(get_leaderboard(top_n=2))
        
        self.assertEqual(len(leaderboard), 2)
        # Should be user4 (40) and user3 (30)
        self.assertEqual(leaderboard[0].daily_karma, 40)
        self.assertEqual(leaderboard[1].daily_karma, 30)
    
    def test_multiple_transactions_aggregated(self):
        """Multiple transactions for same user should be summed."""
        # Give user1 multiple karma events
        self._create_karma(self.user1, 5, 1)
        self._create_karma(self.user1, 5, 2)
        KarmaTransaction.objects.create(
            user=self.user1, points=1, source_type='comment_like', source_id=3
        )
        
        daily_karma = get_user_karma(self.user1.id)
        
        self.assertEqual(daily_karma, 11)  # 5 + 5 + 1
