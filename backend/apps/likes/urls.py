from django.urls import path
from . import views

urlpatterns = [
    path('posts/<int:post_id>/toggle/', views.toggle_post_like_view, name='toggle-post-like'),
    path('comments/<int:comment_id>/toggle/', views.toggle_comment_like_view, name='toggle-comment-like'),
]
