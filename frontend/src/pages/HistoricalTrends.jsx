import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { ArrowLeft, TrendingUp, TrendingDown, BarChart3, Calendar, RefreshCw, AlertCircle, Info } from 'lucide-react';
import { LineChart } from '@/components/charts';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function HistoricalTrends() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Trend data
  const [trendData, setTrendData] = useState(null);
  const [patterns, setPatterns] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [statistics, setStatistics] = useState(null);

  // Filters
  const [timeRange, setTimeRange] = useState('30');
  const [metric, setMetric] = useState('efs_scores');
  const [granularity, setGranularity] = useState('daily');

  useEffect(() => {
    fetchTrendData();
  }, [timeRange, metric, granularity]);

  const fetchTrendData = async () => {
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Authorization': `Bearer ${token}`
      };

      // Fetch trends
      const trendsResponse = await fetch(
        `${API_BASE_URL}/api/historical/trends?days=${timeRange}&metric=${metric}&granularity=${granularity}`,
        { headers }
      );

      if (trendsResponse.ok) {
        const data = await trendsResponse.json();
        setTrendData(data);
      } else {
        throw new Error('Failed to fetch trend data');
      }

      // Fetch patterns
      const patternsResponse = await fetch(`${API_BASE_URL}/api/historical/patterns`, {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ days: parseInt(timeRange) })
      });

      if (patternsResponse.ok) {
        const data = await patternsResponse.json();
        setPatterns(data);
      }

      // Fetch statistics
      const statsResponse = await fetch(`${API_BASE_URL}/api/historical/statistics`, { headers });
      if (statsResponse.ok) {
        const data = await statsResponse.json();
        setStatistics(data);
      }
    } catch (err) {
      console.error('Error fetching historical data:', err);
      setError('Failed to load historical data');
    } finally {
      setLoading(false);
    }
  };

  const fetchComparison = async (period1, period2) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/historical/compare`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          period1,
          period2
        })
      });

      if (response.ok) {
        const data = await response.json();
        setComparison(data);
      }
    } catch (err) {
      console.error('Error fetching comparison:', err);
    }
  };

  const getTrendBadge = (trend) => {
    if (!trend) return null;

    const value = parseFloat(trend);
    if (value > 0) {
      return (
        <Badge className="bg-green-100 text-green-800">
          <TrendingUp className="w-3 h-3 mr-1" />
          +{value.toFixed(1)}%
        </Badge>
      );
    } else if (value < 0) {
      return (
        <Badge className="bg-red-100 text-red-800">
          <TrendingDown className="w-3 h-3 mr-1" />
          {value.toFixed(1)}%
        </Badge>
      );
    }
    return (
      <Badge className="bg-gray-100 text-gray-800">
        No Change
      </Badge>
    );
  };

  const renderTrendChart = () => {
    if (!trendData || !trendData.data || trendData.data.length === 0) {
      return (
        <div className="text-center py-12">
          <BarChart3 className="w-12 h-12 text-slate-400 mx-auto mb-4" />
          <p className="text-slate-600 dark:text-slate-400">No trend data available</p>
        </div>
      );
    }

    // Prepare data for Chart.js LineChart
    const data = trendData.data;
    const labels = data.map(d => d.date || d.period);
    const values = data.map(d => d.value || 0);

    const metricNames = {
      'efs_scores': 'EFS Score',
      'cve_scores': 'CVE Score',
      'bias_scores': 'Bias Score',
      'project_count': 'Projects',
      'analysis_count': 'Analyses'
    };

    return (
      <LineChart
        labels={labels}
        datasets={[
          {
            label: metricNames[metric] || metric,
            data: values,
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            fill: true
          }
        ]}
        height="400px"
        yAxisLabel={metricNames[metric] || metric}
        xAxisLabel="Time Period"
        smooth={true}
      />
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-6">
      <div className="container mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="outline" onClick={() => navigate('/dashboard')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
            <div>
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Historical Trends</h2>
              <p className="text-slate-600 dark:text-slate-400 mt-1">
                Analyze patterns and trends over time
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={fetchTrendData} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Analysis Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Time Range
                </label>
                <Select value={timeRange} onValueChange={setTimeRange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7">Last 7 Days</SelectItem>
                    <SelectItem value="30">Last 30 Days</SelectItem>
                    <SelectItem value="90">Last 90 Days</SelectItem>
                    <SelectItem value="180">Last 6 Months</SelectItem>
                    <SelectItem value="365">Last Year</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Metric
                </label>
                <Select value={metric} onValueChange={setMetric}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="efs_scores">EFS Scores</SelectItem>
                    <SelectItem value="cve_scores">CVE Scores</SelectItem>
                    <SelectItem value="bias_scores">Bias Scores</SelectItem>
                    <SelectItem value="project_count">Project Count</SelectItem>
                    <SelectItem value="analysis_count">Analysis Count</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Granularity
                </label>
                <Select value={granularity} onValueChange={setGranularity}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hourly">Hourly</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Error Display */}
        {error && (
          <Card className="border-red-200 bg-red-50 dark:bg-red-900/20">
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2 text-red-600 dark:text-red-400">
                <AlertCircle className="w-5 h-5" />
                <span>{error}</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Loading State */}
        {loading && !trendData ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-slate-600 dark:text-slate-400">Loading historical data...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Summary Statistics */}
            {trendData && (
              <div className="grid grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                      Current Average
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {trendData.current_avg?.toFixed(2) || 0}
                    </p>
                    {getTrendBadge(trendData.trend_percentage)}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                      Peak Value
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {trendData.peak_value?.toFixed(2) || 0}
                    </p>
                    <p className="text-xs text-slate-500">
                      {trendData.peak_date ? new Date(trendData.peak_date).toLocaleDateString() : '-'}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                      Lowest Value
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {trendData.lowest_value?.toFixed(2) || 0}
                    </p>
                    <p className="text-xs text-slate-500">
                      {trendData.lowest_date ? new Date(trendData.lowest_date).toLocaleDateString() : '-'}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                      Data Points
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {trendData.data_points || 0}
                    </p>
                    <p className="text-xs text-slate-500">
                      {trendData.date_range || 'N/A'}
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Trend Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Trend Visualization</CardTitle>
                <CardDescription>
                  {metric.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} over {timeRange} days
                </CardDescription>
              </CardHeader>
              <CardContent>
                {renderTrendChart()}
              </CardContent>
            </Card>

            {/* Patterns */}
            {patterns && (
              <div className="grid grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Detected Patterns</CardTitle>
                    <CardDescription>Recurring patterns in the data</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {patterns.patterns && patterns.patterns.length > 0 ? (
                      <div className="space-y-3">
                        {patterns.patterns.map((pattern, idx) => (
                          <div key={idx} className="border-l-4 border-blue-600 pl-3 py-2">
                            <p className="font-medium text-slate-900 dark:text-white">
                              {pattern.name || pattern.type}
                            </p>
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                              {pattern.description}
                            </p>
                            {pattern.confidence && (
                              <p className="text-xs text-slate-500 mt-1">
                                Confidence: {(pattern.confidence * 100).toFixed(0)}%
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <Info className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                        <p className="text-slate-600 dark:text-slate-400">No patterns detected</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Key Insights</CardTitle>
                    <CardDescription>Statistical analysis summary</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {statistics ? (
                      <div className="space-y-3">
                        <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                          <span className="text-sm text-slate-600 dark:text-slate-400">Total Projects</span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {statistics.total_projects?.toLocaleString() || 0}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                          <span className="text-sm text-slate-600 dark:text-slate-400">Avg EFS Score</span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {statistics.avg_efs_score?.toFixed(2) || 0}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-slate-200 dark:border-slate-700">
                          <span className="text-sm text-slate-600 dark:text-slate-400">Total Analyses</span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {statistics.total_analyses?.toLocaleString() || 0}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2">
                          <span className="text-sm text-slate-600 dark:text-slate-400">Active Users</span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {statistics.active_users || 0}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <Info className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                        <p className="text-slate-600 dark:text-slate-400">No statistics available</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Info Card */}
            <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200">
              <CardHeader>
                <CardTitle className="text-base">About Historical Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                  <li className="flex items-start space-x-2">
                    <Info className="w-4 h-4 mt-0.5 text-blue-600" />
                    <span>Historical data is aggregated based on your selected granularity</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <Info className="w-4 h-4 mt-0.5 text-blue-600" />
                    <span>Patterns are automatically detected using statistical analysis</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <Info className="w-4 h-4 mt-0.5 text-blue-600" />
                    <span>Trend percentages compare current period to previous period</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <Info className="w-4 h-4 mt-0.5 text-blue-600" />
                    <span>Use longer time ranges for more reliable pattern detection</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}

export default HistoricalTrends;
