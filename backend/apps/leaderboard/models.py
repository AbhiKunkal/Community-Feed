from django.db import models
from django.conf import settings


class KarmaTransaction(models.Model):
    """
    Immutable record of karma events. Leaderboard aggregates these directly
    instead of storing totals on User — keeps things consistent under concurrency.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='karma_transactions',
        help_text='User who received the karma'
    )
    points = models.IntegerField(
        help_text='+5 for post like, +1 for comment like'
    )
    source_type = models.CharField(
        max_length=20,
        choices=[
            ('post_like', 'Post Like'),
            ('comment_like', 'Comment Like'),
        ],
        help_text='Type of action that generated karma'
    )
    source_id = models.PositiveIntegerField(
        help_text='ID of the Like that generated this karma'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'karma_transactions'
        indexes = [
            # For leaderboard aggregation: filter by time, group by user
            models.Index(fields=['created_at', 'user']),
            models.Index(fields=['user', 'created_at']),
            # For finding transaction by source (when unliking)
            models.Index(fields=['source_type', 'source_id']),
        ]
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username}: {self.points:+d} karma ({self.source_type})"
