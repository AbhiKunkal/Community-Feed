from django.urls import path
from . import views

urlpatterns = [
    path('', views.CommentCreateView.as_view(), name='comment-create'),
    path('<int:pk>/', views.CommentDetailView.as_view(), name='comment-detail'),
]
