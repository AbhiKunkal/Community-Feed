import { useState, useEffect } from 'react';
import LoadingSpinner from '../common/LoadingSpinner';
import { getLeaderboard } from '../../api/client';

/**
 * Leaderboard Widget Component
 * 
 * Displays top 5 users by karma earned in the last 24 hours.
 * Updates dynamically.
 */
export default function Leaderboard() {
    const [leaders, setLeaders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchLeaderboard = async () => {
        try {
            const data = await getLeaderboard();
            setLeaders(data);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLeaderboard();

        // Refresh leaderboard every 30 seconds
        const interval = setInterval(fetchLeaderboard, 30000);
        return () => clearInterval(interval);
    }, []);

    const getRankStyle = (rank) => {
        switch (rank) {
            case 1:
                return 'bg-gradient-to-r from-yellow-500 to-amber-400 text-slate-900';
            case 2:
                return 'bg-gradient-to-r from-slate-300 to-slate-400 text-slate-900';
            case 3:
                return 'bg-gradient-to-r from-orange-600 to-amber-600 text-white';
            default:
                return 'bg-slate-700 text-slate-300';
        }
    };

    const getRankIcon = (rank) => {
        if (rank === 1) return '👑';
        if (rank === 2) return '🥈';
        if (rank === 3) return '🥉';
        return rank;
    };

    return (
        <div className="glass rounded-xl p-6">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold gradient-text">Leaderboard</h2>
                <span className="text-xs text-slate-500 bg-slate-800 px-2 py-1 rounded">
                    Last 24h
                </span>
            </div>

            {loading ? (
                <div className="py-8">
                    <LoadingSpinner size="md" />
                </div>
            ) : error ? (
                <div className="py-8 text-center">
                    <p className="text-red-400 text-sm mb-2">{error}</p>
                    <button
                        onClick={fetchLeaderboard}
                        className="text-primary-400 text-sm hover:underline"
                    >
                        Retry
                    </button>
                </div>
            ) : leaders.length === 0 ? (
                <div className="py-8 text-center">
                    <p className="text-slate-400 text-sm">No activity in the last 24 hours</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {leaders.map((user, index) => (
                        <div
                            key={user.id}
                            className={`
                flex items-center gap-3 p-3 rounded-lg transition-all
                ${index === 0 ? 'glass-light border border-yellow-500/30' : 'hover:bg-slate-800/50'}
              `}
                        >
                            {/* Rank Badge */}
                            <div
                                className={`
                  w-8 h-8 rounded-full flex items-center justify-center
                  text-sm font-bold ${getRankStyle(user.rank)}
                `}
                            >
                                {getRankIcon(user.rank)}
                            </div>

                            {/* User Avatar */}
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white font-semibold">
                                {user.username.charAt(0).toUpperCase()}
                            </div>

                            {/* User Info */}
                            <div className="flex-1 min-w-0">
                                <p className="font-medium text-slate-200 truncate">
                                    {user.username}
                                </p>
                                <p className="text-xs text-slate-500">
                                    Rank #{user.rank}
                                </p>
                            </div>

                            {/* Karma Points */}
                            <div className="text-right">
                                <p className="font-bold text-primary-400">
                                    {user.daily_karma}
                                </p>
                                <p className="text-xs text-slate-500">karma</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Legend */}
            <div className="mt-6 pt-4 border-t border-slate-700/50">
                <div className="text-xs text-slate-500 space-y-1">
                    <p>💜 Post like = +5 karma</p>
                    <p>💬 Comment like = +1 karma</p>
                </div>
            </div>
        </div>
    );
}
