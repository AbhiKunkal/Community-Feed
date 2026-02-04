"""
Tests for comment tree fetching efficiency.

These tests verify:
1. Comment tree is built correctly
2. N+1 queries are avoided
3. Nested comments are properly linked
"""
from django.test import TestCase
from django.test.utils import CaptureQueriesContext
from django.db import connection
from apps.users.models import User
from apps.posts.models import Post
from apps.comments.models import Comment
from apps.comments.tree_utils import build_comment_tree


class CommentTreeTest(TestCase):
    """Test comment tree building."""
    
    def setUp(self):
        self.user = User.objects.create_user('testuser', 'test@test.com', 'password123')
        self.post = Post.objects.create(author=self.user, content='Test post')
    
    def test_empty_tree(self):
        """Post with no comments should return empty list."""
        tree = build_comment_tree(self.post.id)
        self.assertEqual(tree, [])
    
    def test_flat_comments(self):
        """Root level comments should be returned as list."""
        Comment.objects.create(post=self.post, author=self.user, content='Comment 1')
        Comment.objects.create(post=self.post, author=self.user, content='Comment 2')
        
        tree = build_comment_tree(self.post.id)
        
        self.assertEqual(len(tree), 2)
        self.assertEqual(tree[0]['content'], 'Comment 1')
        self.assertEqual(tree[1]['content'], 'Comment 2')
    
    def test_nested_comments(self):
        """Replies should be nested under parent."""
        parent = Comment.objects.create(post=self.post, author=self.user, content='Parent')
        Comment.objects.create(post=self.post, author=self.user, content='Child', parent=parent)
        
        tree = build_comment_tree(self.post.id)
        
        self.assertEqual(len(tree), 1)  # Only parent at root
        self.assertEqual(tree[0]['content'], 'Parent')
        self.assertEqual(len(tree[0]['replies']), 1)
        self.assertEqual(tree[0]['replies'][0]['content'], 'Child')
    
    def test_deeply_nested_comments(self):
        """Tree should handle unlimited nesting depth."""
        # Create a chain: root -> level1 -> level2 -> level3
        root = Comment.objects.create(post=self.post, author=self.user, content='Root')
        level1 = Comment.objects.create(post=self.post, author=self.user, content='Level 1', parent=root)
        level2 = Comment.objects.create(post=self.post, author=self.user, content='Level 2', parent=level1)
        Comment.objects.create(post=self.post, author=self.user, content='Level 3', parent=level2)
        
        tree = build_comment_tree(self.post.id)
        
        self.assertEqual(len(tree), 1)
        self.assertEqual(tree[0]['content'], 'Root')
        self.assertEqual(tree[0]['replies'][0]['content'], 'Level 1')
        self.assertEqual(tree[0]['replies'][0]['replies'][0]['content'], 'Level 2')
        self.assertEqual(tree[0]['replies'][0]['replies'][0]['replies'][0]['content'], 'Level 3')
    
    def test_query_count_is_constant(self):
        """
        CRITICAL: Query count should be constant regardless of comment count.
        
        This test verifies that we avoid N+1 queries.
        """
        # Create 50 nested comments
        parent = None
        for i in range(50):
            comment = Comment.objects.create(
                post=self.post,
                author=self.user,
                content=f'Comment {i}',
                parent=parent
            )
            if i % 5 == 0:  # Create branching structure
                parent = comment
        
        # Count queries during tree building
        with CaptureQueriesContext(connection) as context:
            tree = build_comment_tree(self.post.id)
        
        # Should be a small constant number of queries (1-2)
        # NOT 50+ queries (which would indicate N+1)
        query_count = len(context.captured_queries)
        
        self.assertLessEqual(
            query_count, 3,
            f"Expected <=3 queries, got {query_count}. N+1 query problem detected!"
        )
        
        # Verify we actually got all comments
        def count_comments(nodes):
            total = len(nodes)
            for node in nodes:
                total += count_comments(node.get('replies', []))
            return total
        
        self.assertEqual(count_comments(tree), 50)
