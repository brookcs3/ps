import { useEffect, useRef } from 'react';

function ActivityLog({ activities }) {
  const logEndRef = useRef(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activities]);

  const getActivityIcon = (type) => {
    switch (type) {
      case 'item-shared':
        return '✓';
      case 'share-cycle-start':
        return '🔄';
      case 'share-cycle-complete':
        return '✅';
      case 'captcha-detected':
        return '⚠️';
      case 'captcha-solved':
        return '✓';
      case 'login-success':
        return '🔑';
      case 'automation-error':
        return '❌';
      case 'daily-limit-reached':
        return '🚫';
      case 'waiting-for-next-cycle':
        return '⏰';
      default:
        return 'ℹ️';
    }
  };

  const getActivityColor = (type) => {
    switch (type) {
      case 'item-shared':
      case 'share-cycle-complete':
      case 'login-success':
      case 'captcha-solved':
        return 'text-green-400';
      case 'captcha-detected':
      case 'slowing-down':
        return 'text-yellow-400';
      case 'automation-error':
      case 'daily-limit-reached':
        return 'text-red-400';
      default:
        return 'text-gray-300';
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 h-full">
      <h2 className="text-xl font-semibold mb-4 flex items-center">
        <span className="mr-2">📋</span>
        Activity Log
      </h2>

      <div className="bg-gray-900 rounded-lg p-4 h-[500px] xl:h-[calc(100vh-20rem)] overflow-y-auto">
        {activities.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <p>No activity yet</p>
            <p className="text-sm mt-2">Start automation to see logs appear here</p>
          </div>
        ) : (
          <div className="space-y-2">
            {activities.map((activity, index) => (
              <div
                key={index}
                className="flex items-start gap-3 p-2 hover:bg-gray-800 rounded transition-colors"
              >
                <span className="text-lg flex-shrink-0">{getActivityIcon(activity.type)}</span>
                <div className="flex-1 min-w-0">
                  <p className={`${getActivityColor(activity.type)} text-sm leading-tight`}>
                    {activity.message}
                  </p>
                  <p className="text-gray-500 text-xs mt-1">{formatTime(activity.timestamp)}</p>
                </div>
              </div>
            ))}
            <div ref={logEndRef} />
          </div>
        )}
      </div>

      {/* Quick Stats */}
      {activities.length > 0 && (
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <div className="bg-gray-900 rounded p-2">
            <p className="text-gray-400 text-xs">Total Events</p>
            <p className="text-lg font-semibold text-white">{activities.length}</p>
          </div>
          <div className="bg-gray-900 rounded p-2">
            <p className="text-gray-400 text-xs">Shares</p>
            <p className="text-lg font-semibold text-green-400">
              {activities.filter((a) => a.type === 'item-shared').length}
            </p>
          </div>
          <div className="bg-gray-900 rounded p-2">
            <p className="text-gray-400 text-xs">Errors</p>
            <p className="text-lg font-semibold text-red-400">
              {activities.filter((a) => a.type === 'automation-error' || a.type === 'item-error').length}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default ActivityLog;
