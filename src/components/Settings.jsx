import { useState } from 'react';

function Settings({ config, credentials, onConfigUpdate, onCredentialsUpdate, onClose }) {
  const [localConfig, setLocalConfig] = useState(config);
  const [localCredentials, setLocalCredentials] = useState(credentials);
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState('credentials');

  const handleSave = () => {
    onConfigUpdate(localConfig);

    if (localCredentials.username && localCredentials.password) {
      onCredentialsUpdate(localCredentials.username, localCredentials.password);
    }

    onClose();
  };

  const updateConfig = (path, value) => {
    const keys = path.split('.');
    const newConfig = { ...localConfig };

    let current = newConfig;
    for (let i = 0; i < keys.length - 1; i++) {
      current = current[keys[i]];
    }
    current[keys[keys.length - 1]] = value;

    setLocalConfig(newConfig);
  };

  return (
    <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <h2 className="text-xl font-semibold">⚙️ Settings</h2>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white transition-colors"
        >
          ✕
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-700">
        {['credentials', 'sharing', 'schedule', 'safety'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 font-medium capitalize transition-colors ${
              activeTab === tab
                ? 'bg-gray-700 text-white border-b-2 border-purple-500'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-6 max-h-[500px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-gray-900">
        {/* Credentials Tab */}
        {activeTab === 'credentials' && (
          <div className="space-y-4">
            <div className="bg-yellow-900/20 border border-yellow-500/50 rounded-lg p-4 mb-4">
              <p className="text-yellow-400 text-sm">
                ⚠️ <strong>Security Warning:</strong> Credentials are stored in plain text locally.
                This is for educational purposes only. Use a test account.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Poshmark Username</label>
              <input
                type="text"
                value={localCredentials.username}
                onChange={(e) =>
                  setLocalCredentials({ ...localCredentials, username: e.target.value })
                }
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="your_username"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={localCredentials.password}
                  onChange={(e) =>
                    setLocalCredentials({ ...localCredentials, password: e.target.value })
                  }
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent pr-10"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Sharing Tab */}
        {activeTab === 'sharing' && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium mb-2">Daily Share Target</label>
              <input
                type="number"
                value={localConfig.dailyShareTarget}
                onChange={(e) => updateConfig('dailyShareTarget', parseInt(e.target.value))}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500"
                min="1000"
                max="9000"
                step="100"
              />
              <p className="text-gray-400 text-xs mt-1">
                Recommended: 7000-8000 (safe buffer below 9500 share jail limit)
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Share Delay (seconds): {localConfig.shareDelaySeconds}s
              </label>
              <input
                type="range"
                value={localConfig.shareDelaySeconds}
                onChange={(e) => updateConfig('shareDelaySeconds', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider-thumb"
                min="2"
                max="15"
                step="1"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>Fast (2s)</span>
                <span>Recommended (5s)</span>
                <span>Slow (15s)</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Randomize Timing</p>
                <p className="text-xs text-gray-400">Adds natural variance to delays</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={localConfig.randomizeTiming}
                  onChange={(e) => updateConfig('randomizeTiming', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-700 peer-focus:ring-2 peer-focus:ring-purple-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
              </label>
            </div>

            {localConfig.randomizeTiming && (
              <div>
                <label className="block text-sm font-medium mb-2">
                  Randomization Percent: ±{localConfig.randomizationPercent}%
                </label>
                <input
                  type="range"
                  value={localConfig.randomizationPercent}
                  onChange={(e) => updateConfig('randomizationPercent', parseInt(e.target.value))}
                  className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                  min="10"
                  max="50"
                  step="5"
                />
              </div>
            )}

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Share to Posh Parties</p>
                <p className="text-xs text-gray-400">Auto-share to parties at 9AM, 12PM, 4PM, 7PM PT</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={localConfig.poshParties.enabled}
                  onChange={(e) => updateConfig('poshParties.enabled', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-700 peer-focus:ring-2 peer-focus:ring-purple-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Community Engagement</p>
                <p className="text-xs text-gray-400">Share others' items (reduces bot detection)</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={localConfig.communityEngagement.enabled}
                  onChange={(e) => updateConfig('communityEngagement.enabled', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-700 peer-focus:ring-2 peer-focus:ring-purple-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
              </label>
            </div>
          </div>
        )}

        {/* Schedule Tab */}
        {activeTab === 'schedule' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Enable Schedule</p>
                <p className="text-xs text-gray-400">Only share during specified hours</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={localConfig.schedule.enabled}
                  onChange={(e) => updateConfig('schedule.enabled', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-700 peer-focus:ring-2 peer-focus:ring-purple-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
              </label>
            </div>

            {localConfig.schedule.enabled && (
              <div>
                <label className="block text-sm font-medium mb-3">Active Hours (PT)</label>
                <div className="grid grid-cols-6 gap-2">
                  {Array.from({ length: 24 }, (_, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        const hours = localConfig.schedule.activeHours.includes(i)
                          ? localConfig.schedule.activeHours.filter((h) => h !== i)
                          : [...localConfig.schedule.activeHours, i].sort((a, b) => a - b);
                        updateConfig('schedule.activeHours', hours);
                      }}
                      className={`py-2 text-sm rounded transition-colors ${
                        localConfig.schedule.activeHours.includes(i)
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                      }`}
                    >
                      {i}
                    </button>
                  ))}
                </div>
                <p className="text-gray-400 text-xs mt-2">
                  Recommended: 9AM-8PM PT (peak activity hours)
                </p>
              </div>
            )}
          </div>
        )}

        {/* Safety Tab */}
        {activeTab === 'safety' && (
          <div className="space-y-6">
            <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4 mb-4">
              <p className="text-red-400 text-sm">
                ⚠️ These settings help prevent "share jail" (temporary ban after ~9500 shares/day)
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Pause at Share Count: {localConfig.safety.pauseAtShareCount}
              </label>
              <input
                type="range"
                value={localConfig.safety.pauseAtShareCount}
                onChange={(e) => updateConfig('safety.pauseAtShareCount', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                min="7000"
                max="9000"
                step="100"
              />
              <p className="text-gray-400 text-xs mt-1">
                Automation pauses when hitting this limit
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Slow Down at Share Count: {localConfig.safety.slowDownAtShareCount}
              </label>
              <input
                type="range"
                value={localConfig.safety.slowDownAtShareCount}
                onChange={(e) => updateConfig('safety.slowDownAtShareCount', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                min="6000"
                max="8500"
                step="100"
              />
              <p className="text-gray-400 text-xs mt-1">
                Delays increase by 50% when hitting this threshold
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Max CAPTCHAs Per Day: {localConfig.safety.maxCaptchaPerDay}
              </label>
              <input
                type="range"
                value={localConfig.safety.maxCaptchaPerDay}
                onChange={(e) => updateConfig('safety.maxCaptchaPerDay', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                min="3"
                max="10"
                step="1"
              />
              <p className="text-gray-400 text-xs mt-1">
                Pause automation if CAPTCHA appears this many times
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Occasional Pauses</p>
                <p className="text-xs text-gray-400">Random 5-15s pauses (simulates distraction)</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={localConfig.behavior.occasionalPauses}
                  onChange={(e) => updateConfig('behavior.occasionalPauses', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-700 peer-focus:ring-2 peer-focus:ring-purple-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex justify-end gap-3 p-4 border-t border-gray-700">
        <button
          onClick={onClose}
          className="px-6 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          className="px-6 py-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold rounded-lg transition-all"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}

export default Settings;
