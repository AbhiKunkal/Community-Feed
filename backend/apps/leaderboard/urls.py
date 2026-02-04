from django.urls import path
from . import views

urlpatterns = [
    path('', views.leaderboard_view, name='leaderboard'),
    path('users/<int:user_id>/', views.user_karma_view, name='user-karma'),
]
