import { useState, useEffect } from 'react';
import Feed from './components/Feed/Feed';
import CommentSection from './components/Comments/CommentSection';
import Leaderboard from './components/Leaderboard/Leaderboard';
import LoadingSpinner from './components/common/LoadingSpinner';
import { getCurrentUser, login, register, logout } from './api/client';

/**
 * Main App Component
 */
export default function App() {
    const [currentUser, setCurrentUser] = useState(null);
    const [selectedPostId, setSelectedPostId] = useState(null);
    const [authMode, setAuthMode] = useState(null); // 'login' | 'register' | null
    const [authLoading, setAuthLoading] = useState(true);
    const [authError, setAuthError] = useState(null);

    // Check for existing session on mount
    useEffect(() => {
        const checkAuth = async () => {
            try {
                const user = await getCurrentUser();
                setCurrentUser(user);
            } catch (error) {
                // Not logged in - that's okay
            } finally {
                setAuthLoading(false);
            }
        };
        checkAuth();
    }, []);

    const handleLogin = async (e) => {
        e.preventDefault();
        setAuthError(null);
        const formData = new FormData(e.target);
        const username = formData.get('username');
        const password = formData.get('password');

        try {
            const user = await login(username, password);
            setCurrentUser(user);
            setAuthMode(null);
        } catch (error) {
            setAuthError(error.message);
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setAuthError(null);
        const formData = new FormData(e.target);
        const username = formData.get('username');
        const password = formData.get('password');

        try {
            await register(username, password);
            // Auto-login after registration
            const user = await login(username, password);
            setCurrentUser(user);
            setAuthMode(null);
        } catch (error) {
            setAuthError(error.message);
        }
    };

    const handleLogout = async () => {
        try {
            await logout();
            setCurrentUser(null);
        } catch (error) {
            console.error('Logout failed:', error);
        }
    };

    if (authLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    return (
        <div className="min-h-screen">
            {/* Header */}
            <header className="sticky top-0 z-50 glass border-b border-slate-700/50">
                <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
                    <h1
                        className="text-2xl font-bold gradient-text cursor-pointer"
                        onClick={() => setSelectedPostId(null)}
                    >
                        Community Feed
                    </h1>

                    <div className="flex items-center gap-4">
                        {currentUser ? (
                            <>
                                <span className="text-slate-300">
                                    Welcome, <span className="font-semibold text-primary-400">{currentUser.username}</span>
                                </span>
                                <button
                                    onClick={handleLogout}
                                    className="px-4 py-2 text-sm text-slate-400 hover:text-slate-200 border border-slate-600 hover:border-slate-500 rounded-lg transition-colors"
                                >
                                    Logout
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    onClick={() => setAuthMode('login')}
                                    className="px-4 py-2 text-sm text-slate-300 hover:text-white transition-colors"
                                >
                                    Login
                                </button>
                                <button
                                    onClick={() => setAuthMode('register')}
                                    className="px-4 py-2 text-sm bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-500 hover:to-accent-500 rounded-lg font-medium transition-all"
                                >
                                    Sign Up
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Feed / Post Detail */}
                    <div className="lg:col-span-2">
                        {selectedPostId ? (
                            <CommentSection
                                postId={selectedPostId}
                                currentUser={currentUser}
                                onBack={() => setSelectedPostId(null)}
                            />
                        ) : (
                            <Feed
                                onPostClick={(id) => setSelectedPostId(id)}
                                currentUser={currentUser}
                            />
                        )}
                    </div>

                    {/* Sidebar */}
                    <aside className="lg:col-span-1">
                        <div className="sticky top-24">
                            <Leaderboard />
                        </div>
                    </aside>
                </div>
            </main>

            {/* Auth Modal */}
            {authMode && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="glass rounded-2xl p-8 w-full max-w-md mx-4 animate-slide-up">
                        <h2 className="text-2xl font-bold gradient-text mb-6">
                            {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
                        </h2>

                        {authError && (
                            <div className="bg-red-500/20 border border-red-500/50 text-red-300 px-4 py-3 rounded-lg mb-4">
                                {authError}
                            </div>
                        )}

                        <form onSubmit={authMode === 'login' ? handleLogin : handleRegister}>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm text-slate-400 mb-2">Username</label>
                                    <input
                                        type="text"
                                        name="username"
                                        required
                                        className="w-full bg-slate-800/50 border border-slate-600/50 rounded-lg px-4 py-3 text-slate-200 focus:outline-none focus:border-primary-500"
                                        placeholder="Enter username"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-slate-400 mb-2">Password</label>
                                    <input
                                        type="password"
                                        name="password"
                                        required
                                        minLength={8}
                                        className="w-full bg-slate-800/50 border border-slate-600/50 rounded-lg px-4 py-3 text-slate-200 focus:outline-none focus:border-primary-500"
                                        placeholder="Enter password"
                                    />
                                </div>
                            </div>

                            <div className="flex gap-3 mt-6">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAuthMode(null);
                                        setAuthError(null);
                                    }}
                                    className="flex-1 px-4 py-3 text-slate-400 hover:text-slate-200 border border-slate-600 hover:border-slate-500 rounded-lg transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 px-4 py-3 bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-500 hover:to-accent-500 rounded-lg font-medium transition-all"
                                >
                                    {authMode === 'login' ? 'Login' : 'Sign Up'}
                                </button>
                            </div>
                        </form>

                        <p className="text-center text-slate-500 text-sm mt-6">
                            {authMode === 'login' ? (
                                <>
                                    Don't have an account?{' '}
                                    <button
                                        onClick={() => {
                                            setAuthMode('register');
                                            setAuthError(null);
                                        }}
                                        className="text-primary-400 hover:underline"
                                    >
                                        Sign up
                                    </button>
                                </>
                            ) : (
                                <>
                                    Already have an account?{' '}
                                    <button
                                        onClick={() => {
                                            setAuthMode('login');
                                            setAuthError(null);
                                        }}
                                        className="text-primary-400 hover:underline"
                                    >
                                        Login
                                    </button>
                                </>
                            )}
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
