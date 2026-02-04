from rest_framework import serializers
from .models import Like


class LikeSerializer(serializers.ModelSerializer):
    """Serializer for likes."""
    
    class Meta:
        model = Like
        fields = ['id', 'user', 'post', 'comment', 'created_at']
        read_only_fields = ['id', 'user', 'created_at']
