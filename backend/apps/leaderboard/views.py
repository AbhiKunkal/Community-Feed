from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .services import get_leaderboard, get_user_karma
from .serializers import LeaderboardEntrySerializer


@api_view(['GET'])
@permission_classes([AllowAny])
def leaderboard_view(request):
    """Top 5 users by karma in the last 24 hours (rolling window)."""
    users = get_leaderboard(top_n=5, window_hours=24)
    
    # Add rank to each user
    results = []
    for rank, user in enumerate(users, start=1):
        user.rank = rank
        results.append(user)
    
    serializer = LeaderboardEntrySerializer(results, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
def user_karma_view(request, user_id):
    """
    Get karma stats for a specific user.
    
    GET /api/leaderboard/users/{user_id}/
    """
    from apps.users.models import User
    from .services import get_user_total_karma
    
    try:
        user = User.objects.get(pk=user_id)
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=404)
    
    return Response({
        'id': user.id,
        'username': user.username,
        'daily_karma': get_user_karma(user_id, window_hours=24),
        'total_karma': get_user_total_karma(user_id),
    })
