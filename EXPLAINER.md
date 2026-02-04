# Technical Explainer

This document explains the key architectural decisions made in the Community Feed project.

---

## 1. The Tree: Comment Tree Fetching Strategy

### Problem

Loading a post with ~50 nested comments must NOT cause 50 queries (N+1 problem).

### Solution: Adjacency List + Single-Query Fetch + In-Memory Tree Building

```python
# apps/comments/tree_utils.py

def build_comment_tree(post_id, user_id=None):
    # 1. Single query: fetch ALL comments for the post
    queryset = Comment.objects.filter(post_id=post_id)\
        .select_related('author')\
        .annotate(like_count=Count('likes'))
    
    comments = list(queryset.order_by('created_at'))
    
    # 2. Build lookup map: O(n)
    comment_map = {c.id: {'data': c, 'replies': []} for c in comments}
    
    # 3. Build tree by linking children to parents: O(n)
    roots = []
    for comment in comments:
        node = comment_map[comment.id]
        if comment.parent_id is None:
            roots.append(node)
        else:
            comment_map[comment.parent_id]['replies'].append(node)
    
    return roots
```

### Why This Approach

| Approach | Query Count | Complexity | Trade-offs |
|----------|-------------|------------|------------|
| **Adjacency List + In-Memory Tree** | 1 | O(n) | ✅ Chosen: Simple, efficient |
| Recursive CTE (SQL) | 1 | O(n) | Complex SQL, SQLite limitations |
| Materialized Path | 1 | O(n log n) | Complex writes, string manipulation |
| Nested Sets | 1 | O(n) | Very complex writes, fragile |

**Verification**: The test `test_query_count_is_constant` in `tests/test_comments_queries.py` confirms that fetching 50 nested comments uses only 1-3 queries.

**Scaling Note**: The `parent_id` and `post_id` fields are indexed to ensure the single bulk comment fetch remains efficient as data grows.

**Serialization Strategy**: The tree is serialized recursively in Python after in-memory construction, avoiding additional DB hits during DRF serialization.

---

## 2. The Math: Leaderboard Aggregation

### Problem

Display Top 5 users by karma earned in the LAST 24 HOURS. Must be computed dynamically, not stored.

### Solution: Time-Windowed Aggregation from Transaction Log

```python
# apps/leaderboard/services.py

def get_leaderboard(top_n=5, window_hours=24):
    cutoff = timezone.now() - timedelta(hours=window_hours)
    
    return User.objects.filter(
        karma_transactions__created_at__gte=cutoff
    ).annotate(
        daily_karma=Coalesce(Sum('karma_transactions__points'), 0)
    ).order_by('-daily_karma')[:top_n]
```

### SQL Equivalent

```sql
SELECT users.*, SUM(karma_transactions.points) as daily_karma
FROM users
INNER JOIN karma_transactions 
    ON karma_transactions.user_id = users.id
WHERE karma_transactions.created_at >= NOW() - INTERVAL '24 hours'
GROUP BY users.id
ORDER BY daily_karma DESC
LIMIT 5;
```

### Why This Is Correct

1. **No Stored Totals**: We never store running karma totals that could become stale
2. **Time-Window**: Filter at query level ensures precision
3. **Atomic**: Like creation and KarmaTransaction creation happen in same transaction
4. **Indexed**: Composite index on `(created_at, user_id)` supports efficient filtering by time window and grouping by user
5. **Scaling**: This query scans only transactions in the time window, not the entire user table, making performance proportional to recent activity rather than total user count

### Karma Rules Enforcement

| Action | Karma | Implementation |
|--------|-------|----------------|
| Post Like | +5 | `KarmaTransaction.objects.create(user=post.author, points=5, ...)` |
| Comment Like | +1 | `KarmaTransaction.objects.create(user=comment.author, points=1, ...)` |
| Unlike | Remove | `KarmaTransaction.objects.filter(...).delete()` |
| Self-Like | 0 | `if post.author != user:` check |

---

## 3. The AI Audit: Identified and Fixed Issues

### Issue 1: Race Condition in Like Toggle

**AI-Generated Bug**:
```python
# WRONG: Check-then-create race condition
def toggle_like(user, post):
    if Like.objects.filter(user=user, post=post).exists():
        Like.objects.filter(user=user, post=post).delete()
    else:
        Like.objects.create(user=user, post=post)  # Can create duplicates!
```

**Problem**: Between checking `.exists()` and calling `.create()`, another request could create the like, causing duplicates.

**Fix Applied**:
```python
# CORRECT: Use SELECT FOR UPDATE and transaction
@transaction.atomic
def toggle_post_like(user, post):
    existing_like = Like.objects.select_for_update().filter(
        user=user, post=post
    ).first()
    
    if existing_like:
        existing_like.delete()
        return ('unliked', True)
    
    try:
        like = Like.objects.create(user=user, post=post)
        return ('liked', True)
    except IntegrityError:
        return ('error', False)  # DB constraint caught race
```

### Issue 2: Missing Database Constraints

**AI-Generated Bug**: Relying only on application-level checks for uniqueness.

**Fix Applied**: Added database-level constraints:
```python
class Like(models.Model):
    class Meta:
        constraints = [
            UniqueConstraint(
                fields=['user', 'post'],
                condition=Q(post__isnull=False),
                name='unique_user_post_like'
            ),
            # ... additional constraints
        ]
```

### Issue 3: N+1 in Comment Tree

**AI-Generated Bug**:
```python
# WRONG: Recursive database queries
def get_replies(comment):
    replies = Comment.objects.filter(parent=comment)
    return [{'data': r, 'replies': get_replies(r)} for r in replies]
```

**Problem**: Each level of nesting triggers a new query.

**Fix Applied**: Fetch all comments once, build tree in memory (see Section 1).

### Key Lesson

This reinforced the importance of database-enforced invariants over application-level checks when dealing with concurrent systems.

---

## 4. Concurrency Safety Summary

| Layer | Protection |
|-------|------------|
| Database | `UniqueConstraint` prevents duplicate likes |
| Transaction | `@transaction.atomic` ensures consistency |
| Row Lock | `select_for_update()` prevents race conditions |
| Error Handling | `IntegrityError` caught as fallback |

**Idempotency Guarantee**: Repeated requests cannot violate uniqueness constraints, ensuring safe retries.

---

## 5. Performance Characteristics

| Operation | Query Count | Time Complexity |
|-----------|-------------|-----------------|
| List posts | 1 | O(n) |
| Get post with comments | 1-2 | O(n) |
| Toggle like | 2-3 | O(1) |
| Get leaderboard | 1 | O(k log k) where k = transactions in 24h |

All operations are constant in query count regardless of data size.
