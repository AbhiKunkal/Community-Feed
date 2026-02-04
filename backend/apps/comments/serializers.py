from rest_framework import serializers
from .models import Comment
from apps.users.serializers import UserSerializer


class CommentSerializer(serializers.ModelSerializer):
    """Serializer for comments (flat structure)."""
    author = UserSerializer(read_only=True)
    like_count = serializers.IntegerField(read_only=True, default=0)
    user_has_liked = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = [
            'id', 'post', 'parent', 'author', 'content',
            'like_count', 'user_has_liked', 'created_at'
        ]
        read_only_fields = ['id', 'author', 'like_count', 'created_at']

    def get_user_has_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            if hasattr(obj, 'user_liked'):
                return obj.user_liked
            return obj.likes.filter(user=request.user).exists()
        return False


class CommentCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating comments."""
    
    class Meta:
        model = Comment
        fields = ['id', 'post', 'parent', 'content', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate(self, attrs):
        # Validate that parent comment belongs to the same post
        parent = attrs.get('parent')
        post = attrs.get('post')
        
        if parent and parent.post_id != post.id:
            raise serializers.ValidationError({
                'parent': 'Parent comment must belong to the same post.'
            })
        
        return attrs

    def create(self, validated_data):
        validated_data['author'] = self.context['request'].user
        return super().create(validated_data)
