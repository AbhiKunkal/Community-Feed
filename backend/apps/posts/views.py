from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from django.db.models import Count, Exists, OuterRef
from .models import Post
from .serializers import PostListSerializer, PostCreateSerializer, PostDetailSerializer
from apps.comments.tree_utils import build_comment_tree


class PostListCreateView(generics.ListCreateAPIView):
    """
    GET: List all posts with like counts (efficient single query + annotation)
    POST: Create a new post
    """
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return PostCreateSerializer
        return PostListSerializer

    def get_queryset(self):
        """
        Fetch posts with like_count annotation.
        This avoids N+1 by computing like_count in the database.
        """
        queryset = Post.objects.select_related('author').annotate(
            like_count=Count('likes')
        )
        
        # Annotate whether current user has liked each post
        if self.request.user.is_authenticated:
            from apps.likes.models import Like
            queryset = queryset.annotate(
                user_liked=Exists(
                    Like.objects.filter(
                        user=self.request.user,
                        post=OuterRef('pk')
                    )
                )
            )
        
        return queryset.order_by('-created_at')


class PostDetailView(generics.RetrieveAPIView):
    """
    GET: Retrieve a single post with its comment tree.
    The comment tree is fetched efficiently in a single query.
    """
    serializer_class = PostDetailSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        queryset = Post.objects.select_related('author').annotate(
            like_count=Count('likes')
        )
        
        if self.request.user.is_authenticated:
            from apps.likes.models import Like
            queryset = queryset.annotate(
                user_liked=Exists(
                    Like.objects.filter(
                        user=self.request.user,
                        post=OuterRef('pk')
                    )
                )
            )
        
        return queryset

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        
        # Build comment tree efficiently (single query)
        user_id = request.user.id if request.user.is_authenticated else None
        instance.comment_tree = build_comment_tree(instance.id, user_id)
        
        serializer = self.get_serializer(instance)
        return Response(serializer.data)
