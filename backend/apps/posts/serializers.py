from rest_framework import serializers
from django.db.models import Count
from .models import Post
from apps.users.serializers import UserSerializer


class PostListSerializer(serializers.ModelSerializer):
    """Serializer for listing posts with like count."""
    author = UserSerializer(read_only=True)
    like_count = serializers.IntegerField(read_only=True)
    user_has_liked = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = ['id', 'author', 'content', 'like_count', 'user_has_liked', 'created_at']
        read_only_fields = ['id', 'author', 'like_count', 'created_at']

    def get_user_has_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            # This uses prefetched data if available
            if hasattr(obj, 'user_liked'):
                return obj.user_liked
            return obj.likes.filter(user=request.user).exists()
        return False


class PostCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating posts."""
    
    class Meta:
        model = Post
        fields = ['id', 'content', 'created_at']
        read_only_fields = ['id', 'created_at']

    def create(self, validated_data):
        validated_data['author'] = self.context['request'].user
        return super().create(validated_data)


class PostDetailSerializer(PostListSerializer):
    """Serializer for post detail with comments."""
    comments = serializers.SerializerMethodField()

    class Meta(PostListSerializer.Meta):
        fields = PostListSerializer.Meta.fields + ['comments']

    def get_comments(self, obj):
        # Comments are fetched and structured in the view
        # This avoids N+1 by using the prefetched comment_tree
        if hasattr(obj, 'comment_tree'):
            return obj.comment_tree
        return []
