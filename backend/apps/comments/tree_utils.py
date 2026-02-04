"""
Comment tree builder — fetches all comments in one query and builds the tree in memory.

We use adjacency list (parent_id) instead of nested sets or materialized path because
we always fetch the full tree per post anyway, making the simpler approach sufficient.
"""
from django.db.models import Count, Exists, OuterRef
from .models import Comment


def build_comment_tree(post_id, user_id=None):
    """
    Build nested comment tree for a post. Single query, O(n) tree construction.
    """
    # Single query: fetch all comments for the post with annotations
    queryset = Comment.objects.filter(post_id=post_id).select_related('author')
    
    # Annotate with like count
    queryset = queryset.annotate(like_count=Count('likes'))
    
    # Annotate with user_liked if user is authenticated
    if user_id:
        from apps.likes.models import Like
        queryset = queryset.annotate(
            user_liked=Exists(
                Like.objects.filter(
                    user_id=user_id,
                    comment=OuterRef('pk')
                )
            )
        )
    
    comments = list(queryset.order_by('created_at'))
    
    # Build lookup map: comment_id -> comment dict with replies list
    comment_map = {}
    for comment in comments:
        comment_map[comment.id] = {
            'id': comment.id,
            'author': {
                'id': comment.author.id,
                'username': comment.author.username,
            },
            'content': comment.content,
            'like_count': comment.like_count,
            'user_has_liked': getattr(comment, 'user_liked', False),
            'created_at': comment.created_at.isoformat(),
            'parent_id': comment.parent_id,
            'replies': [],  # Will be populated below
        }
    
    # Build tree by linking children to parents
    roots = []
    for comment in comments:
        node = comment_map[comment.id]
        if comment.parent_id is None:
            # Root level comment
            roots.append(node)
        else:
            # Attach to parent's replies
            parent_node = comment_map.get(comment.parent_id)
            if parent_node:
                parent_node['replies'].append(node)
            else:
                # Orphaned comment (parent deleted) - treat as root
                roots.append(node)
    
    return roots


def get_comment_with_ancestors(comment_id):
    """
    Get a comment along with its ancestor chain.
    Useful for permalinks to nested comments.
    
    Returns list from root ancestor to the target comment.
    """
    comment = Comment.objects.select_related('author').get(pk=comment_id)
    
    ancestors = []
    current = comment
    while current.parent_id:
        current = Comment.objects.select_related('author').get(pk=current.parent_id)
        ancestors.insert(0, current)
    
    return ancestors + [comment]
