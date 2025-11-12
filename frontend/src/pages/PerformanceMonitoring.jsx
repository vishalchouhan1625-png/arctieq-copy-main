import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import { ArrowLeft, Activity, Database, Zap, TrendingUp, TrendingDown, AlertTriangle, RefreshCw, CheckCircle } from 'lucide-react';
import { BarChart, DoughnutChart } from '@/components/charts';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function PerformanceMonitoring() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [optimizeLoading, setOptimizeLoading] = useState(false);

  // Performance data
  const [performanceSummary, setPerformanceSummary] = useState(null);
  const [slowQueries, setSlowQueries] = useState([]);
  const [cacheStats, setCacheStats] = useState(null);
  const [metrics, setMetrics] = useState(null);

  useEffect(() => {
    fetchAllPerformanceData();
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchAllPerformanceData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchAllPerformanceData = async () => {
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      // Fetch all performance data in parallel
      const [summaryRes, queriesRes, cacheRes, metricsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/performance/summary`, { headers }),
        fetch(`${API_BASE_URL}/api/performance/slow-queries`, { headers }),
        fetch(`${API_BASE_URL}/api/cache/stats`, { headers }),
        fetch(`${API_BASE_URL}/api/performance/metrics`, { headers })
      ]);

      if (summaryRes.ok) {
        const data = await summaryRes.json();
        setPerformanceSummary(data);
      }

      if (queriesRes.ok) {
        const data = await queriesRes.json();
        setSlowQueries(data.slow_queries || []);
      }

      if (cacheRes.ok) {
        const data = await cacheRes.json();
        setCacheStats(data);
      }

      if (metricsRes.ok) {
        const data = await metricsRes.json();
        setMetrics(data);
      }
    } catch (err) {
      console.error('Error fetching performance data:', err);
      setError('Failed to load performance data');
    } finally {
      setLoading(false);
    }
  };

  const handleOptimizeDatabase = async () => {
    if (!confirm('Are you sure you want to optimize the database? This may take a few moments.')) {
      return;
    }

    setOptimizeLoading(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/performance/optimize`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        alert('Database optimization completed successfully');
        fetchAllPerformanceData();
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Failed to optimize database');
      }
    } catch (err) {
      console.error('Optimization error:', err);
      alert('Failed to optimize database');
    } finally {
      setOptimizeLoading(false);
    }
  };

  const handleClearCache = async () => {
    if (!confirm('Are you sure you want to clear the cache?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/cache/clear`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        alert('Cache cleared successfully');
        fetchAllPerformanceData();
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Failed to clear cache');
      }
    } catch (err) {
      console.error('Cache clear error:', err);
      alert('Failed to clear cache');
    }
  };

  const formatDuration = (ms) => {
    if (ms < 1000) return `${ms.toFixed(0)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const getHealthBadge = (status) => {
    const statusConfig = {
      healthy: { color: 'bg-green-100 text-green-800', icon: CheckCircle },
      warning: { color: 'bg-yellow-100 text-yellow-800', icon: AlertTriangle },
      critical: { color: 'bg-red-100 text-red-800', icon: AlertTriangle }
    };

    const config = statusConfig[status] || statusConfig.warning;
    const Icon = config.icon;

    return (
      <Badge className={config.color}>
        <Icon className="w-3 h-3 mr-1" />
        {status.toUpperCase()}
      </Badge>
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
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Performance Monitoring</h2>
              <p className="text-slate-600 dark:text-slate-400 mt-1">
                Real-time system performance metrics and optimization
              </p>
            </div>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" onClick={fetchAllPerformanceData} disabled={loading}>
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button variant="outline" onClick={handleClearCache}>
              <Database className="w-4 h-4 mr-2" />
              Clear Cache
            </Button>
            <Button variant="default" onClick={handleOptimizeDatabase} disabled={optimizeLoading}>
              {optimizeLoading ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Zap className="w-4 h-4 mr-2" />
              )}
              Optimize DB
            </Button>
          </div>
        </div>

        {/* Loading State */}
        {loading && !performanceSummary ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-slate-600 dark:text-slate-400">Loading performance data...</p>
            </div>
          </div>
        ) : (
          <>
            {/* System Health Overview */}
            <div className="grid grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    System Status
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <Activity className="w-8 h-8 text-blue-600" />
                    {performanceSummary && getHealthBadge(performanceSummary.health_status || 'healthy')}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    Avg Response Time
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {performanceSummary ? formatDuration(performanceSummary.avg_response_time || 0) : '-'}
                    </p>
                    {performanceSummary?.response_trend && (
                      <div className="flex items-center text-xs">
                        {performanceSummary.response_trend > 0 ? (
                          <>
                            <TrendingUp className="w-3 h-3 text-red-500 mr-1" />
                            <span className="text-red-500">+{performanceSummary.response_trend}%</span>
                          </>
                        ) : (
                          <>
                            <TrendingDown className="w-3 h-3 text-green-500 mr-1" />
                            <span className="text-green-500">{performanceSummary.response_trend}%</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    Cache Hit Rate
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {cacheStats ? `${cacheStats.hit_rate?.toFixed(1) || 0}%` : '-'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {cacheStats ? `${cacheStats.hits || 0} hits / ${cacheStats.total || 0} requests` : '-'}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    Total Requests
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {metrics ? metrics.total_requests?.toLocaleString() || 0 : '-'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {metrics ? `${metrics.requests_per_minute || 0} req/min` : '-'}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Performance Summary */}
            {performanceSummary && (
              <div className="grid grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Response Time Metrics</CardTitle>
                    <CardDescription>Endpoint response time analysis</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <BarChart
                      labels={['Average', 'Median', 'P95', 'Max']}
                      datasets={[
                        {
                          label: 'Response Time (ms)',
                          data: [
                            performanceSummary.avg_response_time || 0,
                            performanceSummary.median_response_time || 0,
                            performanceSummary.p95_response_time || 0,
                            performanceSummary.max_response_time || 0
                          ],
                          backgroundColor: [
                            'rgba(59, 130, 246, 0.8)',
                            'rgba(16, 185, 129, 0.8)',
                            'rgba(245, 158, 11, 0.8)',
                            'rgba(239, 68, 68, 0.8)'
                          ],
                          borderColor: [
                            '#3b82f6',
                            '#10b981',
                            '#f59e0b',
                            '#ef4444'
                          ]
                        }
                      ]}
                      height="300px"
                      yAxisLabel="Time (ms)"
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Database Metrics</CardTitle>
                    <CardDescription>Database performance statistics</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600 dark:text-slate-400">Total Queries</span>
                        <span className="text-lg font-semibold text-slate-900 dark:text-white">
                          {performanceSummary.total_queries?.toLocaleString() || 0}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600 dark:text-slate-400">Avg Query Time</span>
                        <span className="text-lg font-semibold text-slate-900 dark:text-white">
                          {formatDuration(performanceSummary.avg_query_time || 0)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600 dark:text-slate-400">Slow Queries</span>
                        <span className={`text-lg font-semibold ${slowQueries.length > 10 ? 'text-red-600' : 'text-slate-900 dark:text-white'}`}>
                          {slowQueries.length}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-600 dark:text-slate-400">Connection Pool</span>
                        <span className="text-lg font-semibold text-slate-900 dark:text-white">
                          {performanceSummary.active_connections || 0} / {performanceSummary.max_connections || 100}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Slow Queries */}
            <Card>
              <CardHeader>
                <CardTitle>Slow Queries</CardTitle>
                <CardDescription>
                  Queries taking longer than 1 second (last 24 hours)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {slowQueries.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
                    <p className="text-slate-600 dark:text-slate-400">No slow queries detected</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Query</TableHead>
                          <TableHead>Duration</TableHead>
                          <TableHead>Executions</TableHead>
                          <TableHead>Avg Time</TableHead>
                          <TableHead>Last Execution</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {slowQueries.map((query, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="font-mono text-xs max-w-md truncate">
                              {query.query || query.endpoint || '-'}
                            </TableCell>
                            <TableCell>
                              <Badge className={query.duration > 5000 ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}>
                                {formatDuration(query.duration || 0)}
                              </Badge>
                            </TableCell>
                            <TableCell>{query.executions?.toLocaleString() || 1}</TableCell>
                            <TableCell>{formatDuration(query.avg_time || query.duration || 0)}</TableCell>
                            <TableCell className="text-xs">
                              {query.last_execution ? new Date(query.last_execution).toLocaleString() : '-'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Cache Statistics */}
            {cacheStats && (
              <div className="grid grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Cache Statistics</CardTitle>
                    <CardDescription>Redis cache performance metrics</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-slate-600 dark:text-slate-400">Total Entries</p>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white">
                          {cacheStats.total_entries?.toLocaleString() || 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-slate-600 dark:text-slate-400">Memory Used</p>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white">
                          {cacheStats.memory_used_mb ? `${cacheStats.memory_used_mb.toFixed(1)} MB` : '-'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-slate-600 dark:text-slate-400">Evictions</p>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white">
                          {cacheStats.evictions?.toLocaleString() || 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-slate-600 dark:text-slate-400">Expired Keys</p>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white">
                          {cacheStats.expired_keys?.toLocaleString() || 0}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Cache Hit/Miss Ratio</CardTitle>
                    <CardDescription>Cache effectiveness visualization</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <DoughnutChart
                      labels={['Cache Hits', 'Cache Misses']}
                      data={[
                        cacheStats.hits || 0,
                        (cacheStats.total || 0) - (cacheStats.hits || 0)
                      ]}
                      colors={['#10b981', '#ef4444']}
                      height="250px"
                      centerText={`${cacheStats.hit_rate?.toFixed(1) || 0}%`}
                    />
                  </CardContent>
                </Card>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default PerformanceMonitoring;
