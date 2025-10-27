import React, { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { Activity, TrendingUp, Footprints, AlertCircle, CheckCircle, Loader } from 'lucide-react';

const GaitAnalysisDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    console.log('React component mounted and ready');
    
    // Setup message handler for Flutter WebView
    const handleMessage = (event) => {
      try {
        const receivedData = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        console.log('Received data from Flutter:', receivedData);
        setData(receivedData);
        setLoading(false);
        setError(null);
      } catch (err) {
        console.error('Error parsing data:', err);
        setError('Failed to parse data from Flutter');
        setLoading(false);
      }
    };

    // Listen for messages from Flutter
    window.addEventListener('message', handleMessage);
    document.addEventListener('message', handleMessage); // For iOS

    // Expose function for Flutter to call directly - CRITICAL for data passing
    window.updateGaitData = (jsonData) => {
      try {
        console.log('updateGaitData called with:', typeof jsonData);
        const parsedData = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
        console.log('Data successfully parsed:', parsedData);
        setData(parsedData);
        setLoading(false);
        setError(null);
        return 'SUCCESS';
      } catch (err) {
        console.error('Error in updateGaitData:', err);
        setError('Failed to update data: ' + err.message);
        setLoading(false);
        return 'ERROR: ' + err.message;
      }
    };

    // Signal to Flutter that WebView is ready
    const notifyFlutterReady = () => {
      console.log('Notifying Flutter that WebView is ready');
      if (window.FlutterChannel) {
        window.FlutterChannel.postMessage('WEBVIEW_READY');
      }
    };

    // Notify immediately
    notifyFlutterReady();
    
    // Also notify after a short delay (in case Flutter isn't listening yet)
    setTimeout(notifyFlutterReady, 100);
    setTimeout(notifyFlutterReady, 500);

    console.log('window.updateGaitData is now available:', typeof window.updateGaitData);

    return () => {
      window.removeEventListener('message', handleMessage);
      document.removeEventListener('message', handleMessage);
      delete window.updateGaitData;
    };
  }, []);

  // Helper function to safely get nested values
  const safeGet = (obj, path, defaultValue = null) => {
    return path.split('.').reduce((acc, part) => acc && acc[part] !== undefined ? acc[part] : defaultValue, obj);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-16 h-16 text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-white text-xl">Waiting for data from Flutter...</p>
          <p className="text-slate-400 text-sm mt-2">Initializing WebView bridge</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center bg-red-900 bg-opacity-50 p-8 rounded-xl">
          <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <p className="text-white text-xl mb-2">Error Loading Data</p>
          <p className="text-red-300">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
          <p className="text-white text-xl">No data available</p>
        </div>
      </div>
    );
  }

  // Prepare chart data with null checks
  const pressureComparisonData = data.per_sensor ? Object.keys(data.per_sensor).map(key => ({
    name: key.replace('(kPa)', ''),
    mean: safeGet(data.per_sensor[key], 'peak_mean', 0),
    max: safeGet(data.per_sensor[key], 'peak_max', 0),
    min: safeGet(data.per_sensor[key], 'peak_min', 0)
  })) : [];

  const gaitTimingData = data.gait_parameters ? [
    { 
      parameter: 'Stance', 
      Right: safeGet(data.gait_parameters, 'right.stance_mean_ms', 0), 
      Left: safeGet(data.gait_parameters, 'left.stance_mean_ms', 0) 
    },
    { 
      parameter: 'Swing', 
      Right: safeGet(data.gait_parameters, 'right.swing_mean_ms', 0), 
      Left: safeGet(data.gait_parameters, 'left.swing_mean_ms', 0) 
    },
    { 
      parameter: 'Stride', 
      Right: safeGet(data.gait_parameters, 'right.stride_mean_ms', 0), 
      Left: safeGet(data.gait_parameters, 'left.stride_mean_ms', 0) 
    }
  ] : [];

  const asymmetryData = data.asymmetry ? [
    { metric: 'Stance', value: safeGet(data.asymmetry, 'stance_LR_ratio', 1), fullMark: 1 },
    { metric: 'Swing', value: safeGet(data.asymmetry, 'swing_LR_ratio', 1), fullMark: 1 },
    { metric: 'Stride', value: safeGet(data.asymmetry, 'stride_LR_ratio', 1), fullMark: 1 }
  ] : [];

  const peakCountData = data.per_sensor ? Object.keys(data.per_sensor).map(key => ({
    sensor: key.replace('(kPa)', ''),
    count: safeGet(data.per_sensor[key], 'peak_count', 0),
    side: key.includes('_R') ? 'Right' : 'Left'
  })) : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-cyan-500 rounded-2xl p-8 mb-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Gait Analysis Dashboard</h1>
              <p className="text-blue-100">Patient Pressure & Movement Analytics</p>
              {safeGet(data, 'metadata.subject_demographics') && (
                <p className="text-blue-200 text-sm mt-2">
                  Age: {safeGet(data, 'metadata.subject_demographics.age', 'N/A')} | 
                  Height: {safeGet(data, 'metadata.subject_demographics.height', 'N/A')}cm | 
                  Weight: {safeGet(data, 'metadata.subject_demographics.weight', 'N/A')}kg
                </p>
              )}
            </div>
            <Activity className="w-16 h-16 text-white opacity-80" />
          </div>
        </div>

        {/* Classification Card */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl p-6 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-white font-semibold text-lg">Classification</h3>
              <CheckCircle className="w-8 h-8 text-white" />
            </div>
            <p className="text-3xl font-bold text-white mb-1">
              {safeGet(data, 'classification.label', 'Unknown')}
            </p>
            <p className="text-green-100">
              Confidence: {safeGet(data, 'classification.confidence') ? 
                (safeGet(data, 'classification.confidence') * 100).toFixed(0) : 'N/A'}%
            </p>
          </div>

          <div className="bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl p-6 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-white font-semibold text-lg">Symmetry Status</h3>
              <Footprints className="w-8 h-8 text-white" />
            </div>
            <p className="text-3xl font-bold text-white mb-1">
              {safeGet(data, 'asymmetry.symmetry_flag', 'Unknown')}
            </p>
            <p className="text-purple-100">
              Avg Deviation: {safeGet(data, 'asymmetry.avg_deviation') ? 
                (safeGet(data, 'asymmetry.avg_deviation') * 100).toFixed(2) : 'N/A'}%
            </p>
          </div>

          <div className="bg-gradient-to-br from-orange-500 to-red-600 rounded-xl p-6 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-white font-semibold text-lg">Recording Time</h3>
              <TrendingUp className="w-8 h-8 text-white" />
            </div>
            <p className="text-3xl font-bold text-white mb-1">
              {safeGet(data, 'metadata.recording_time_ms') ? 
                (safeGet(data, 'metadata.recording_time_ms') / 1000).toFixed(1) : 'N/A'}s
            </p>
            <p className="text-orange-100">
              {safeGet(data, 'metadata.dynamic_rows_kept', 'N/A')} active samples
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-slate-800 rounded-xl p-2 mb-6 flex gap-2">
          {['overview', 'pressure', 'gait', 'asymmetry'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${
                activeTab === tab
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Content Panels */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-slate-800 rounded-xl p-6 shadow-xl">
              <h3 className="text-xl font-bold text-white mb-4">Pressure Distribution</h3>
              {pressureComparisonData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={pressureComparisonData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="name" stroke="#9CA3AF" angle={-45} textAnchor="end" height={100} />
                    <YAxis stroke="#9CA3AF" label={{ value: 'Pressure (kPa)', angle: -90, position: 'insideLeft', fill: '#9CA3AF' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }} />
                    <Legend />
                    <Bar dataKey="mean" fill="#3B82F6" name="Mean" />
                    <Bar dataKey="max" fill="#10B981" name="Max" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-72 flex items-center justify-center text-slate-400">
                  No pressure data available
                </div>
              )}
            </div>

            <div className="bg-slate-800 rounded-xl p-6 shadow-xl">
              <h3 className="text-xl font-bold text-white mb-4">Gait Timing Comparison</h3>
              {gaitTimingData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={gaitTimingData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="parameter" stroke="#9CA3AF" />
                    <YAxis stroke="#9CA3AF" label={{ value: 'Time (ms)', angle: -90, position: 'insideLeft', fill: '#9CA3AF' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }} />
                    <Legend />
                    <Bar dataKey="Right" fill="#F59E0B" />
                    <Bar dataKey="Left" fill="#8B5CF6" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-72 flex items-center justify-center text-slate-400">
                  No gait timing data available
                </div>
              )}
            </div>

            <div className="bg-slate-800 rounded-xl p-6 shadow-xl">
              <h3 className="text-xl font-bold text-white mb-4">Peak Detection Count</h3>
              {peakCountData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={peakCountData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="sensor" stroke="#9CA3AF" angle={-45} textAnchor="end" height={100} />
                    <YAxis stroke="#9CA3AF" />
                    <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }} />
                    <Bar dataKey="count" name="Peak Count">
                      {peakCountData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.side === 'Right' ? '#F59E0B' : '#8B5CF6'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-72 flex items-center justify-center text-slate-400">
                  No peak count data available
                </div>
              )}
            </div>

            <div className="bg-slate-800 rounded-xl p-6 shadow-xl">
              <h3 className="text-xl font-bold text-white mb-4">Symmetry Analysis</h3>
              {asymmetryData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={asymmetryData}>
                    <PolarGrid stroke="#374151" />
                    <PolarAngleAxis dataKey="metric" stroke="#9CA3AF" />
                    <PolarRadiusAxis angle={90} domain={[0.9, 1.1]} stroke="#9CA3AF" />
                    <Radar name="L/R Ratio" dataKey="value" stroke="#06B6D4" fill="#06B6D4" fillOpacity={0.6} />
                    <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }} />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-72 flex items-center justify-center text-slate-400">
                  No asymmetry data available
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'pressure' && (
          <div className="bg-slate-800 rounded-xl p-6 shadow-xl">
            <h3 className="text-2xl font-bold text-white mb-6">Detailed Pressure Analysis</h3>
            {data.per_sensor ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <ResponsiveContainer width="100%" height={350}>
                  <BarChart data={pressureComparisonData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="name" stroke="#9CA3AF" angle={-45} textAnchor="end" height={100} />
                    <YAxis stroke="#9CA3AF" />
                    <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }} />
                    <Legend />
                    <Bar dataKey="mean" fill="#3B82F6" name="Mean Pressure" />
                    <Bar dataKey="max" fill="#10B981" name="Max Pressure" />
                    <Bar dataKey="min" fill="#EF4444" name="Min Pressure" />
                  </BarChart>
                </ResponsiveContainer>
                
                <div className="bg-slate-700 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-white mb-4">Sensor Statistics</h4>
                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {Object.keys(data.per_sensor).map(sensor => (
                      <div key={sensor} className="bg-slate-600 rounded-lg p-3">
                        <p className="font-semibold text-cyan-400 mb-2">{sensor}</p>
                        <div className="grid grid-cols-2 gap-2 text-sm text-slate-300">
                          <div>Peaks: {safeGet(data.per_sensor[sensor], 'peak_count', 'N/A')}</div>
                          <div>Mean: {safeGet(data.per_sensor[sensor], 'peak_mean') ? 
                            safeGet(data.per_sensor[sensor], 'peak_mean').toFixed(3) : 'N/A'} kPa</div>
                          <div>Std: {safeGet(data.per_sensor[sensor], 'peak_std') ? 
                            safeGet(data.per_sensor[sensor], 'peak_std').toFixed(3) : 'N/A'}</div>
                          <div>Flat: {safeGet(data.per_sensor[sensor], 'flat_fraction') ? 
                            (safeGet(data.per_sensor[sensor], 'flat_fraction') * 100).toFixed(1) : 'N/A'}%</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-96 flex items-center justify-center text-slate-400">
                No pressure sensor data available
              </div>
            )}
          </div>
        )}

        {activeTab === 'gait' && (
          <div className="space-y-6">
            <div className="bg-slate-800 rounded-xl p-6 shadow-xl">
              <h3 className="text-2xl font-bold text-white mb-6">Gait Parameters</h3>
              {data.gait_parameters ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={gaitTimingData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="parameter" stroke="#9CA3AF" />
                      <YAxis stroke="#9CA3AF" />
                      <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }} />
                      <Legend />
                      <Bar dataKey="Right" fill="#F59E0B" />
                      <Bar dataKey="Left" fill="#8B5CF6" />
                    </BarChart>
                  </ResponsiveContainer>

                  <div className="bg-slate-700 rounded-lg p-4">
                    <h4 className="text-lg font-semibold text-white mb-4">Movement Metrics</h4>
                    <div className="space-y-4">
                      <div className="bg-slate-600 rounded-lg p-4">
                        <p className="text-cyan-400 font-semibold mb-2">Right Side</p>
                        <div className="space-y-1 text-sm text-slate-300">
                          <p>Speed: {safeGet(data.gait_parameters, 'right.speed_m_s') ? 
                            safeGet(data.gait_parameters, 'right.speed_m_s').toFixed(3) : 'N/A'} m/s</p>
                          <p>Cadence: {safeGet(data.gait_parameters, 'right.cadence_spm') ? 
                            safeGet(data.gait_parameters, 'right.cadence_spm').toFixed(1) : 'N/A'} spm</p>
                          <p>Step Length: {safeGet(data.gait_parameters, 'right.step_length_m') ? 
                            safeGet(data.gait_parameters, 'right.step_length_m').toFixed(3) : 'N/A'} m</p>
                        </div>
                      </div>
                      <div className="bg-slate-600 rounded-lg p-4">
                        <p className="text-purple-400 font-semibold mb-2">Left Side</p>
                        <div className="space-y-1 text-sm text-slate-300">
                          <p>Speed: {safeGet(data.gait_parameters, 'left.speed_m_s') ? 
                            safeGet(data.gait_parameters, 'left.speed_m_s').toFixed(3) : 'N/A'} m/s</p>
                          <p>Cadence: {safeGet(data.gait_parameters, 'left.cadence_spm') ? 
                            safeGet(data.gait_parameters, 'left.cadence_spm').toFixed(1) : 'N/A'} spm</p>
                          <p>Step Length: {safeGet(data.gait_parameters, 'left.step_length_m') ? 
                            safeGet(data.gait_parameters, 'left.step_length_m').toFixed(3) : 'N/A'} m</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-96 flex items-center justify-center text-slate-400">
                  No gait parameters available
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'asymmetry' && (
          <div className="bg-slate-800 rounded-xl p-6 shadow-xl">
            <h3 className="text-2xl font-bold text-white mb-6">Asymmetry Analysis</h3>
            {data.asymmetry ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ResponsiveContainer width="100%" height={350}>
                  <RadarChart data={asymmetryData}>
                    <PolarGrid stroke="#374151" />
                    <PolarAngleAxis dataKey="metric" stroke="#9CA3AF" />
                    <PolarRadiusAxis angle={90} domain={[0.9, 1.1]} stroke="#9CA3AF" />
                    <Radar name="L/R Ratio" dataKey="value" stroke="#06B6D4" fill="#06B6D4" fillOpacity={0.6} />
                    <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }} />
                  </RadarChart>
                </ResponsiveContainer>

                <div className="bg-slate-700 rounded-lg p-6">
                  <h4 className="text-lg font-semibold text-white mb-4">Ratio Analysis</h4>
                  <div className="space-y-4">
                    <div className="bg-slate-600 rounded-lg p-4">
                      <p className="text-cyan-400 font-semibold mb-2">Stance L/R Ratio</p>
                      <p className="text-3xl font-bold text-white">
                        {safeGet(data.asymmetry, 'stance_LR_ratio') ? 
                          safeGet(data.asymmetry, 'stance_LR_ratio').toFixed(3) : 'N/A'}
                      </p>
                      <p className="text-sm text-slate-300 mt-1">Ideal: 1.000</p>
                    </div>
                    <div className="bg-slate-600 rounded-lg p-4">
                      <p className="text-cyan-400 font-semibold mb-2">Swing L/R Ratio</p>
                      <p className="text-3xl font-bold text-white">
                        {safeGet(data.asymmetry, 'swing_LR_ratio') ? 
                          safeGet(data.asymmetry, 'swing_LR_ratio').toFixed(3) : 'N/A'}
                      </p>
                      <p className="text-sm text-slate-300 mt-1">Ideal: 1.000</p>
                    </div>
                    <div className="bg-slate-600 rounded-lg p-4">
                      <p className="text-cyan-400 font-semibold mb-2">Stride L/R Ratio</p>
                      <p className="text-3xl font-bold text-white">
                        {safeGet(data.asymmetry, 'stride_LR_ratio') ? 
                          safeGet(data.asymmetry, 'stride_LR_ratio').toFixed(3) : 'N/A'}
                      </p>
                      <p className="text-sm text-slate-300 mt-1">Ideal: 1.000</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-96 flex items-center justify-center text-slate-400">
                No asymmetry data available
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default GaitAnalysisDashboard;