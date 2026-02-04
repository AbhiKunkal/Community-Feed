/**
 * Error Message Component
 */
export default function ErrorMessage({ message, onRetry }) {
    return (
        <div className="glass rounded-xl p-6 text-center">
            <div className="text-red-400 mb-2">
                <svg
                    className="w-12 h-12 mx-auto"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                </svg>
            </div>
            <p className="text-slate-300 mb-4">{message}</p>
            {onRetry && (
                <button
                    onClick={onRetry}
                    className="px-4 py-2 bg-primary-600 hover:bg-primary-500 rounded-lg transition-colors"
                >
                    Try Again
                </button>
            )}
        </div>
    );
}
