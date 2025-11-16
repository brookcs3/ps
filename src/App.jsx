import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/tauri';
import { listen } from '@tauri-apps/api/event';
import ControlPanel from './components/ControlPanel';
import ActivityLog from './components/ActivityLog';
import Statistics from './components/Statistics';
import Settings from './components/Settings';

const DEFAULT_CONFIG = {
  poshmarkUsername: '',
  dailyShareTarget: 8000,
  shareDelaySeconds: 5,
  randomizeTiming: true,
  randomizationPercent: 30,
  schedule: {
    enabled: true,
    activeHours: [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
    timezone: 'America/Los_Angeles'
  },
  poshParties: {
    enabled: true,
    autoShareToParties: true,
    partyTimes: ['09:00', '12:00', '16:00', '19:00']
  },
  communityEngagement: {
    enabled: true,
    shareOthersPerHour: 10
  },
  safety: {
    pauseAtShareCount: 8500,
    slowDownAtShareCount: 7500,
    maxCaptchaPerDay: 5
  },
  behavior: {
    occasionalPauses: true,
    pauseProbability: 0.05,
    longPauseDuration: [5000, 15000]
  }
};

function App() {
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [activityLog, setActivityLog] = useState([]);
  const [stats, setStats] = useState({
    today: {
      total_shares: 0,
      successful_shares: 0,
      failed_shares: 0,
      captcha_encounters: 0,
      cycles_completed: 0
    },
    allTime: { totalShares: 0 },
    last7Days: []
  });
  const [currentStatus, setCurrentStatus] = useState('Stopped');
  const [sharestoday, setSharesToday] = useState(0);
  const [nextCycleIn, setNextCycleIn] = useState(null);
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [showSettings, setShowSettings] = useState(false);

  // Load credentials and stats on mount
  useEffect(() => {
    loadCredentials();
    loadStats();

    // Listen for automation progress events
    const unlisten = listen('automation-progress', (event) => {
      handleProgressUpdate(event.payload);
    });

    return () => {
      unlisten.then((fn) => fn());
    };
  }, []);

  const loadCredentials = async () => {
    try {
      const creds = await invoke('load_credentials');
      setCredentials(creds);
      setConfig((prev) => ({ ...prev, poshmarkUsername: creds.username }));
    } catch (error) {
      console.log('No credentials found:', error);
    }
  };

  const saveCredentials = async (username, password) => {
    try {
      await invoke('save_credentials', { credentials: { username, password } });
      setCredentials({ username, password });
      setConfig((prev) => ({ ...prev, poshmarkUsername: username }));
    } catch (error) {
      console.error('Failed to save credentials:', error);
      alert('Failed to save credentials');
    }
  };

  const loadStats = async () => {
    try {
      const statsData = await invoke('get_stats');
      setStats(statsData);
      setSharesToday(statsData.today.total_shares);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleProgressUpdate = (progress) => {
    console.log('Progress update:', progress);

    // Add to activity log
    setActivityLog((prev) => [
      {
        timestamp: progress.timestamp || new Date().toISOString(),
        type: progress.type,
        message: progress.message
      },
      ...prev.slice(0, 49) // Keep last 50 entries
    ]);

    // Update status based on progress type
    switch (progress.type) {
      case 'share-cycle-start':
        setCurrentStatus('Sharing closet...');
        break;
      case 'item-shared':
        setSharesToday(progress.sharedCount);
        setCurrentStatus(`Shared ${progress.sharedCount}/${progress.totalItems}`);
        break;
      case 'share-cycle-complete':
        setCurrentStatus('Waiting for next cycle');
        loadStats();
        break;
      case 'captcha-detected':
        setCurrentStatus('⚠️ CAPTCHA - User action required');
        break;
      case 'captcha-solved':
        setCurrentStatus('CAPTCHA solved - resuming');
        break;
      case 'daily-limit-reached':
        setCurrentStatus('Daily limit reached');
        break;
      case 'paused':
        setIsPaused(true);
        setCurrentStatus('Paused');
        break;
      case 'resumed':
        setIsPaused(false);
        setCurrentStatus('Running');
        break;
      case 'waiting-for-next-cycle':
        setNextCycleIn(progress.nextCycleIn);
        setCurrentStatus('Waiting for next cycle');
        break;
    }
  };

  const handleStart = async () => {
    // Credentials are hardcoded in Rust backend, so skip frontend check
    try {
      await invoke('start_automation', { config });
      setIsRunning(true);
      setCurrentStatus('Starting...');
    } catch (error) {
      console.error('Failed to start automation:', error);
      alert(`Failed to start: ${error}`);
    }
  };

  const handleStop = async () => {
    try {
      await invoke('stop_automation');
      setIsRunning(false);
      setIsPaused(false);
      setCurrentStatus('Stopped');
    } catch (error) {
      console.error('Failed to stop automation:', error);
    }
  };

  const handlePause = async () => {
    try {
      await invoke('pause_automation');
      setIsPaused(true);
      setCurrentStatus('Paused');
    } catch (error) {
      console.error('Failed to pause automation:', error);
    }
  };

  const handleResume = async () => {
    try {
      await invoke('resume_automation');
      setIsPaused(false);
      setCurrentStatus('Running');
    } catch (error) {
      console.error('Failed to resume automation:', error);
    }
  };

  const handleConfigUpdate = (newConfig) => {
    setConfig(newConfig);

    if (isRunning) {
      invoke('update_config', { config: newConfig });
    }
  };

  return (
    <div className="h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white overflow-hidden">
      <div className="container mx-auto px-4 py-6 h-full flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            Poshmark Share Bot
          </h1>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
          >
            ⚙️ Settings
          </button>
        </div>

        {/* Settings Panel (conditional) */}
        {showSettings && (
          <div className="mb-6">
            <Settings
              config={config}
              credentials={credentials}
              onConfigUpdate={handleConfigUpdate}
              onCredentialsUpdate={saveCredentials}
              onClose={() => setShowSettings(false)}
            />
          </div>
        )}

        {/* Main Content - Scrollable */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 flex-1 overflow-auto pb-4">
          {/* Left Column - Control Panel */}
          <div className="xl:col-span-1 space-y-6">
            <ControlPanel
              isRunning={isRunning}
              isPaused={isPaused}
              currentStatus={currentStatus}
              sharestoday={sharestoday}
              targetShares={config.dailyShareTarget}
              nextCycleIn={nextCycleIn}
              onStart={handleStart}
              onStop={handleStop}
              onPause={handlePause}
              onResume={handleResume}
            />

            {/* Statistics */}
            <Statistics stats={stats} />
          </div>

          {/* Right Column - Activity Log */}
          <div className="xl:col-span-2">
            <ActivityLog activities={activityLog} />
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-gray-500 text-sm">
          <p>⚠️ Educational proof-of-concept only. Use at your own risk.</p>
          <p className="mt-1">Violates Poshmark Terms of Service. Not recommended for production use.</p>
        </div>
      </div>
    </div>
  );
}

export default App;
