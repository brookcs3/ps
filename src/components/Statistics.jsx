import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

function Statistics({ stats }) {
  const { today, allTime, last7Days = [] } = stats;

  // Transform last7Days data for chart
  const chartData = last7Days
    .reverse()
    .map((day) => ({
      date: new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      shares: day.total_shares,
      captchas: day.captcha_encounters
    }));

  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
      <h2 className="text-xl font-semibold mb-4 flex items-center">
        <span className="mr-2">📊</span>
        Statistics
      </h2>

      {/* Today's Stats */}
      <div className="mb-6">
        <h3 className="text-sm text-gray-400 mb-3">Today</h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-gray-900 rounded-lg p-3">
            <p className="text-gray-400 text-xs">Total Shares</p>
            <p className="text-2xl font-bold text-green-400">{today.total_shares || 0}</p>
          </div>
          <div className="bg-gray-900 rounded-lg p-3">
            <p className="text-gray-400 text-xs">Cycles</p>
            <p className="text-2xl font-bold text-blue-400">{today.cycles_completed || 0}</p>
          </div>
          <div className="bg-gray-900 rounded-lg p-3">
            <p className="text-gray-400 text-xs">Success Rate</p>
            <p className="text-2xl font-bold text-purple-400">
              {today.total_shares > 0
                ? ((today.successful_shares / today.total_shares) * 100).toFixed(1)
                : 0}
              %
            </p>
          </div>
          <div className="bg-gray-900 rounded-lg p-3">
            <p className="text-gray-400 text-xs">CAPTCHAs</p>
            <p className="text-2xl font-bold text-yellow-400">{today.captcha_encounters || 0}</p>
          </div>
        </div>
      </div>

      {/* All Time */}
      <div className="mb-6">
        <h3 className="text-sm text-gray-400 mb-3">All Time</h3>
        <div className="bg-gray-900 rounded-lg p-4 text-center">
          <p className="text-gray-400 text-sm">Total Shares</p>
          <p className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            {(allTime.totalShares || 0).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Last 7 Days Chart */}
      {chartData.length > 0 && (
        <div>
          <h3 className="text-sm text-gray-400 mb-3">Last 7 Days</h3>
          <div className="bg-gray-900 rounded-lg p-4">
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="date" tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                <YAxis tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1F2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                />
                <Bar dataKey="shares" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* CAPTCHA Trend */}
          <div className="bg-gray-900 rounded-lg p-4 mt-3">
            <p className="text-gray-400 text-xs mb-2">CAPTCHA Trend</p>
            <ResponsiveContainer width="100%" height={80}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="date" tick={{ fill: '#9CA3AF', fontSize: 10 }} hide />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1F2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                />
                <Line type="monotone" dataKey="captchas" stroke="#FBBF24" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

export default Statistics;
