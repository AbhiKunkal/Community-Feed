from rest_framework import serializers
from apps.users.models import User


class LeaderboardEntrySerializer(serializers.ModelSerializer):
    """Serializer for leaderboard entries."""
    daily_karma = serializers.IntegerField(read_only=True)
    rank = serializers.IntegerField(read_only=True, required=False)

    class Meta:
        model = User
        fields = ['id', 'username', 'daily_karma', 'rank']
