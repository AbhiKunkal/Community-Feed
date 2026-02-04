from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticatedOrReadOnly, IsAuthenticated
from rest_framework.response import Response
from django.db.models import Count
from .models import Comment
from .serializers import CommentSerializer, CommentCreateSerializer


class CommentCreateView(generics.CreateAPIView):
    """Create a new comment on a post."""
    serializer_class = CommentCreateSerializer
    permission_classes = [IsAuthenticated]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        comment = serializer.save()
        
        # Return full comment data with author
        output_serializer = CommentSerializer(comment, context={'request': request})
        return Response(output_serializer.data, status=status.HTTP_201_CREATED)


class CommentDetailView(generics.RetrieveDestroyAPIView):
    """Retrieve or delete a comment."""
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        return Comment.objects.select_related('author').annotate(
            like_count=Count('likes')
        )

    def destroy(self, request, *args, **kwargs):
        comment = self.get_object()
        
        # Only author can delete their comment
        if comment.author != request.user:
            return Response(
                {'error': 'You can only delete your own comments'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        return super().destroy(request, *args, **kwargs)
