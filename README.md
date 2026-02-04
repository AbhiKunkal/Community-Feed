# Community Feed - Playto Engineering Challenge

A production-quality Community Feed with threaded discussions and a dynamic leaderboard.

## Features

- 📝 **Community Feed** - Create and view text posts
- 💬 **Threaded Comments** - Reddit-style unlimited nesting depth
- ❤️ **Like System** - Like posts (+5 karma) and comments (+1 karma)
- 🏆 **Leaderboard** - Top 5 users by karma earned in last 24 hours
- ⚡ **Designed for correctness under concurrency and query efficiency**

## Tech Stack

- **Backend**: Django 4.2 + Django REST Framework
- **Frontend**: React 18 + Vite + Tailwind CSS
- **Database**: SQLite (development). Schema and queries are fully compatible with PostgreSQL, which is recommended for production due to better concurrency and row-level locking behavior.

## Environment Configuration

No external services are required for local development.  
Django runs with default settings using SQLite.

If deploying to production, configure:
- `DEBUG=False`
- `ALLOWED_HOSTS`
- Database settings (PostgreSQL recommended)

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run migrations
python manage.py migrate

# Create a superuser (optional)
python manage.py createsuperuser

# Start the server
python manage.py runserver
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

### Access the App

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000/api/
- Admin: http://localhost:8000/admin/

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/posts/` | List all posts |
| POST | `/api/posts/` | Create a post |
| GET | `/api/posts/{id}/` | Get post with comments |
| POST | `/api/comments/` | Create a comment |
| POST | `/api/likes/posts/{id}/toggle/` | Toggle post like |
| POST | `/api/likes/comments/{id}/toggle/` | Toggle comment like |
| GET | `/api/leaderboard/` | Top 5 users (24h karma) |

## Running Tests

```bash
cd backend

# Run all tests
python manage.py test

# Run specific test modules
python manage.py test tests.test_leaderboard -v2
python manage.py test tests.test_likes_concurrency -v2
python manage.py test tests.test_comments_queries -v2
```

The test suite validates:
- Comment tree query efficiency (prevents N+1)
- Concurrency safety for likes
- Correct leaderboard aggregation within time window

## Project Structure

```
backend/
├── config/          # Django settings
├── apps/
│   ├── users/       # User model & auth
│   ├── posts/       # Post CRUD
│   ├── comments/    # Comments with tree utils
│   ├── likes/       # Like with concurrency safety
│   └── leaderboard/ # Dynamic karma aggregation
└── tests/           # Test suite

frontend/
├── src/
│   ├── api/         # API client
│   ├── components/  # React components
│   │   ├── Feed/
│   │   ├── Comments/
│   │   ├── Leaderboard/
│   │   └── common/
│   └── hooks/       # Custom hooks
└── ...
```

## Key Design Decisions

All derived values (like counts, karma totals) are computed from normalized transaction data rather than stored counters, ensuring correctness under concurrent updates.

See [EXPLAINER.md](./EXPLAINER.md) for detailed technical explanations of:

1. **The Tree** - Comment tree fetching strategy
2. **The Math** - Leaderboard aggregation query
3. **The AI Audit** - AI-generated bug fixes

## License

MIT
