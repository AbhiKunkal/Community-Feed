from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from apps.posts.models import Post
from apps.comments.models import Comment
from .services import toggle_post_like, toggle_comment_like


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def toggle_post_like_view(request, post_id):
    """Toggle like on a post. Returns action and updated like count."""
    post = get_object_or_404(Post, pk=post_id)
    
    action, success = toggle_post_like(request.user, post)
    
    if not success:
        return Response(
            {'error': 'Could not process like. Please try again.'},
            status=status.HTTP_409_CONFLICT
        )
    
    # Get updated like count
    like_count = post.likes.count()
    
    return Response({
        'action': action,
        'like_count': like_count,
        'user_has_liked': action == 'liked'
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def toggle_comment_like_view(request, comment_id):
    """Toggle like on a comment. Returns action and updated like count."""
    comment = get_object_or_404(Comment, pk=comment_id)
    
    action, success = toggle_comment_like(request.user, comment)
    
    if not success:
        return Response(
            {'error': 'Could not process like. Please try again.'},
            status=status.HTTP_409_CONFLICT
        )
    
    # Get updated like count
    like_count = comment.likes.count()
    
    return Response({
        'action': action,
        'like_count': like_count,
        'user_has_liked': action == 'liked'
    })
