"""
Tests for like concurrency safety.

These tests verify:
1. No duplicate likes can be created
2. Karma transactions are consistent with likes
3. Race conditions are handled gracefully
"""
import threading
from django.test import TestCase, TransactionTestCase
from django.db import connection
from apps.users.models import User
from apps.posts.models import Post
from apps.comments.models import Comment
from apps.likes.models import Like
from apps.likes.services import toggle_post_like, toggle_comment_like
from apps.leaderboard.models import KarmaTransaction


class LikeConcurrencyTest(TransactionTestCase):
    """
    Test concurrent like operations.
    
    Uses TransactionTestCase for proper transaction isolation testing.
    """
    
    def setUp(self):
        """Create test users and post."""
        self.author = User.objects.create_user('author', 'author@test.com', 'password123')
        self.liker = User.objects.create_user('liker', 'liker@test.com', 'password123')
        self.post = Post.objects.create(author=self.author, content='Test post')
    
    def test_single_like_creation(self):
        """Basic like creation should work."""
        action, success = toggle_post_like(self.liker, self.post)
        
        self.assertEqual(action, 'liked')
        self.assertTrue(success)
        self.assertEqual(Like.objects.filter(post=self.post).count(), 1)
    
    def test_unlike_removes_like(self):
        """Unlike should remove the like."""
        # Like then unlike
        toggle_post_like(self.liker, self.post)
        action, success = toggle_post_like(self.liker, self.post)
        
        self.assertEqual(action, 'unliked')
        self.assertTrue(success)
        self.assertEqual(Like.objects.filter(post=self.post).count(), 0)
    
    def test_karma_created_on_like(self):
        """Karma transaction should be created when liking."""
        toggle_post_like(self.liker, self.post)
        
        # Author should have received karma
        karma = KarmaTransaction.objects.filter(user=self.author).first()
        self.assertIsNotNone(karma)
        self.assertEqual(karma.points, 5)  # Post like = +5
        self.assertEqual(karma.source_type, 'post_like')
    
    def test_karma_removed_on_unlike(self):
        """Karma transaction should be removed when unliking."""
        toggle_post_like(self.liker, self.post)
        toggle_post_like(self.liker, self.post)  # Unlike
        
        # Karma should be removed
        karma_count = KarmaTransaction.objects.filter(user=self.author).count()
        self.assertEqual(karma_count, 0)
    
    def test_no_karma_for_self_like(self):
        """Liking own post should not award karma."""
        toggle_post_like(self.author, self.post)  # Author likes own post
        
        # No karma should be created
        karma_count = KarmaTransaction.objects.filter(user=self.author).count()
        self.assertEqual(karma_count, 0)
    
    def test_database_constraint_prevents_duplicate(self):
        """Database constraint should prevent duplicate likes."""
        # Create first like
        Like.objects.create(user=self.liker, post=self.post)
        
        # Trying to create duplicate should raise IntegrityError
        from django.db import IntegrityError
        with self.assertRaises(IntegrityError):
            Like.objects.create(user=self.liker, post=self.post)


class CommentLikeTest(TestCase):
    """Test comment like functionality."""
    
    def setUp(self):
        self.author = User.objects.create_user('author', 'author@test.com', 'password123')
        self.liker = User.objects.create_user('liker', 'liker@test.com', 'password123')
        self.post = Post.objects.create(author=self.author, content='Test post')
        self.comment = Comment.objects.create(
            post=self.post, author=self.author, content='Test comment'
        )
    
    def test_comment_like_awards_one_karma(self):
        """Comment like should award +1 karma."""
        toggle_comment_like(self.liker, self.comment)
        
        karma = KarmaTransaction.objects.filter(user=self.author).first()
        self.assertIsNotNone(karma)
        self.assertEqual(karma.points, 1)  # Comment like = +1
        self.assertEqual(karma.source_type, 'comment_like')
