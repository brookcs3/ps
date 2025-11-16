import { useEffect, useState } from 'react';

function ControlPanel({
  isRunning,
  isPaused,
  currentStatus,
  sharestoday,
  targetShares,
  nextCycleIn,
  onStart,
  onStop,
  onPause,
  onResume
}) {
  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    if (!nextCycleIn) {
      setCountdown('');
      return;
    }

    const updateCountdown = () => {
      const minutes = Math.floor(nextCycleIn / 60000);
      const seconds = Math.floor((nextCycleIn % 60000) / 1000);
      setCountdown(`${minutes}m ${seconds}s`);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [nextCycleIn]);

  const progressPercent = (sharestoday / targetShares) * 100;

  const getStatusColor = () => {
    if (!isRunning) return 'text-gray-400';
    if (currentStatus.includes('CAPTCHA')) return 'text-yellow-400';
    if (currentStatus.includes('limit')) return 'text-red-400';
    return 'text-green-400';
  };

  const getProgressColor = () => {
    if (progressPercent >= 95) return 'bg-red-500';
    if (progressPercent >= 85) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
      {/* Status Indicator */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-gray-400 text-sm">Status</p>
          <p className={`text-xl font-semibold ${getStatusColor()}`}>
            {isRunning ? (
              <>
                <span className="inline-block w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse" />
                {currentStatus}
              </>
            ) : (
              <>
                <span className="inline-block w-2 h-2 bg-gray-400 rounded-full mr-2" />
                {currentStatus}
              </>
            )}
          </p>
        </div>
      </div>

      {/* Shares Progress */}
      <div className="mb-6">
        <div className="flex justify-between items-end mb-2">
          <p className="text-gray-400 text-sm">Shares Today</p>
          <p className="text-2xl font-bold">
            {sharestoday.toLocaleString()} <span className="text-gray-400 text-base">/ {targetShares.toLocaleString()}</span>
          </p>
        </div>

        <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
          <div
            className={`h-full ${getProgressColor()} transition-all duration-500 rounded-full`}
            style={{ width: `${Math.min(progressPercent, 100)}%` }}
          />
        </div>

        <p className="text-gray-500 text-xs mt-1 text-right">{progressPercent.toFixed(1)}%</p>
      </div>

      {/* Next Cycle Countdown */}
      {isRunning && countdown && (
        <div className="mb-6 bg-gray-700 rounded-lg p-3">
          <p className="text-gray-400 text-sm mb-1">Next share cycle in:</p>
          <p className="text-xl font-mono text-purple-400">{countdown}</p>
        </div>
      )}

      {/* Control Buttons */}
      <div className="space-y-3">
        {!isRunning ? (
          <button
            onClick={onStart}
            className="w-full py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold rounded-lg transition-all transform hover:scale-105"
          >
            ▶️ Start Automation
          </button>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              {!isPaused ? (
                <button
                  onClick={onPause}
                  className="py-3 bg-yellow-500 hover:bg-yellow-600 text-white font-semibold rounded-lg transition-colors"
                >
                  ⏸ Pause
                </button>
              ) : (
                <button
                  onClick={onResume}
                  className="py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors"
                >
                  ▶️ Resume
                </button>
              )}

              <button
                onClick={onStop}
                className="py-3 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg transition-colors"
              >
                ⏹ Stop
              </button>
            </div>
          </>
        )}
      </div>

      {/* Warning Messages */}
      {progressPercent >= 85 && (
        <div className="mt-4 bg-yellow-900/30 border border-yellow-500/50 rounded-lg p-3">
          <p className="text-yellow-400 text-sm">
            ⚠️ Approaching daily limit. Automation will slow down automatically.
          </p>
        </div>
      )}

      {progressPercent >= 95 && (
        <div className="mt-2 bg-red-900/30 border border-red-500/50 rounded-lg p-3">
          <p className="text-red-400 text-sm">
            🚨 Near share jail threshold! Automation will pause to prevent ban.
          </p>
        </div>
      )}
    </div>
  );
}

export default ControlPanel;
