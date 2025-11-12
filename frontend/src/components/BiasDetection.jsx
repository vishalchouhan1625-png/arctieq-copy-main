import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Progress } from '@/components/ui/progress.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';
import { AlertTriangle, AlertCircle, CheckCircle, BarChart3, Shield, Settings } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function BiasDetection() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sensitivity, setSensitivity] = useState('medium');
  const [savingSensitivity, setSavingSensitivity] = useState(false);

  const fetchBiasAnalysis = async (sensitivityLevel = sensitivity) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/detect-bias?sensitivity=${sensitivityLevel}`);
      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error('Error fetching bias analysis:', error);
      setResult({ error: 'Failed to load bias analysis. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSensitivityChange = async (newSensitivity) => {
    setSensitivity(newSensitivity);
    setSavingSensitivity(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/bias/sensitivity`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ sensitivity: newSensitivity })
      });

      if (response.ok) {
        // Refresh analysis with new sensitivity
        await fetchBiasAnalysis(newSensitivity);
      }
    } catch (error) {
      console.error('Error updating sensitivity:', error);
    } finally {
      setSavingSensitivity(false);
    }
  };

  useEffect(() => {
    fetchBiasAnalysis();
  }, []);

  const getSeverityColor = (severity) => {
    if (!severity) return 'bg-gray-100 text-gray-800';
    const lower = severity.toLowerCase();
    if (lower === 'critical' || lower === 'high') return 'bg-red-100 text-red-800 border-red-300';
    if (lower === 'moderate' || lower === 'medium') return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    return 'bg-green-100 text-green-800 border-green-300';
  };

  const getSeverityIcon = (severity) => {
    if (!severity) return <AlertCircle className="w-5 h-5" />;
    const lower = severity.toLowerCase();
    if (lower === 'critical' || lower === 'high') return <AlertTriangle className="w-5 h-5 text-red-600" />;
    if (lower === 'moderate' || lower === 'medium') return <AlertCircle className="w-5 h-5 text-yellow-600" />;
    return <CheckCircle className="w-5 h-5 text-green-600" />;
  };

  const getBiasScoreColor = (score) => {
    if (score >= 0.7) return 'text-red-600';
    if (score >= 0.4) return 'text-yellow-600';
    return 'text-green-600';
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Bias Detection</h2>
          <p className="text-slate-600 dark:text-slate-400">
            AI-powered analysis of historical LIHTC allocation patterns.
          </p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-slate-600 dark:text-slate-400">Analyzing historical data...</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (result?.error) {
    return (
      <div className="space-y-8">
        <div>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Bias Detection</h2>
          <p className="text-slate-600 dark:text-slate-400">
            AI-powered analysis of historical LIHTC allocation patterns.
          </p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-red-600 dark:text-red-400">{result.error}</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Bias Detection</h2>
        <p className="text-slate-600 dark:text-slate-400">
          AI-powered analysis of historical LIHTC allocation patterns to identify and eliminate systemic bias.
          <strong className="text-slate-900 dark:text-white"> Because AI has no skin in the game</strong>,
          this analysis provides objective insights into fairness and equity.
        </p>
      </div>

      {/* Sensitivity Settings */}
      <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center space-x-2">
            <Settings className="w-4 h-4" />
            <span>Bias Detection Sensitivity</span>
          </CardTitle>
          <CardDescription>
            Adjust the sensitivity of bias detection algorithms to control the threshold for flagging potential bias
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4">
            <div className="flex-1">
              <Select value={sensitivity} onValueChange={handleSensitivityChange} disabled={savingSensitivity}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select sensitivity level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">
                    <div className="flex flex-col items-start">
                      <span className="font-medium">Low Sensitivity</span>
                      <span className="text-xs text-slate-500">Flags only clear, significant bias patterns</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="medium">
                    <div className="flex flex-col items-start">
                      <span className="font-medium">Medium Sensitivity (Default)</span>
                      <span className="text-xs text-slate-500">Balanced detection with moderate thresholds</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="high">
                    <div className="flex flex-col items-start">
                      <span className="font-medium">High Sensitivity</span>
                      <span className="text-xs text-slate-500">Flags even subtle potential bias indicators</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            {savingSensitivity && (
              <div className="flex items-center space-x-2 text-sm text-blue-600">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                <span>Updating...</span>
              </div>
            )}
          </div>
          <div className="mt-3 text-xs text-slate-600 dark:text-slate-400">
            <strong>Current setting:</strong> {sensitivity.charAt(0).toUpperCase() + sensitivity.slice(1)} sensitivity
            {sensitivity === 'low' && ' - Conservative approach, minimizes false positives'}
            {sensitivity === 'medium' && ' - Balanced approach, industry standard'}
            {sensitivity === 'high' && ' - Aggressive approach, prioritizes catching all potential bias'}
          </div>
        </CardContent>
      </Card>

      {/* Overall Bias Score */}
      <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl">Overall Bias Score</CardTitle>
              <CardDescription>
                Composite score across all dimensions (0 = no bias, 1 = maximum bias)
              </CardDescription>
            </div>
            <Shield className="w-12 h-12 text-blue-600" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between mb-4">
            <div className="text-5xl font-bold">
              <span className={getBiasScoreColor(result?.overall_bias_score || 0)}>
                {((result?.overall_bias_score || 0) * 100).toFixed(1)}
              </span>
              <span className="text-2xl text-slate-600">/100</span>
            </div>
            <Badge className={`${getSeverityColor(result?.severity)} text-lg px-4 py-2`}>
              {getSeverityIcon(result?.severity)}
              <span className="ml-2">{result?.severity || 'Unknown'} Severity</span>
            </Badge>
          </div>
          <Progress
            value={(result?.overall_bias_score || 0) * 100}
            className="h-3"
          />
          <div className="mt-4 flex justify-between text-xs text-slate-600">
            <span>No Bias</span>
            <span>Moderate</span>
            <span>Critical</span>
          </div>
        </CardContent>
      </Card>

      {/* Bias Dimensions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Racial/Ethnic Bias */}
        {result?.dimensions?.racial_ethnic && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <BarChart3 className="w-5 h-5 text-purple-600" />
                <span>Racial & Ethnic Bias</span>
              </CardTitle>
              <CardDescription>
                Analysis of approval rates across different racial/ethnic groups
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Bias Score:</span>
                <span className={`text-xl font-bold ${getBiasScoreColor(result.dimensions.racial_ethnic.bias_score)}`}>
                  {(result.dimensions.racial_ethnic.bias_score * 100).toFixed(1)}%
                </span>
              </div>

              <div className="space-y-3">
                <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Approval Rates by Group:
                </div>
                {Object.entries(result.dimensions.racial_ethnic.approval_rates || {}).map(([group, rate]) => (
                  <div key={group} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>{group}:</span>
                      <span className="font-medium">{(rate * 100).toFixed(1)}%</span>
                    </div>
                    <Progress value={rate * 100} className="h-2" />
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Disparate Impact Ratio:</span>
                  <span className="font-medium">
                    {(result.dimensions.racial_ethnic.disparate_impact_ratio * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>80% Rule Test:</span>
                  <Badge variant={result.dimensions.racial_ethnic.passes_80_percent_rule ? "default" : "destructive"}>
                    {result.dimensions.racial_ethnic.passes_80_percent_rule ? "PASS" : "FAIL"}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Geographic Bias */}
        {result?.dimensions?.geographic && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <BarChart3 className="w-5 h-5 text-green-600" />
                <span>Geographic Bias</span>
              </CardTitle>
              <CardDescription>
                Analysis of approval rates across urban, suburban, and rural areas
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Bias Score:</span>
                <span className={`text-xl font-bold ${getBiasScoreColor(result.dimensions.geographic.bias_score)}`}>
                  {(result.dimensions.geographic.bias_score * 100).toFixed(1)}%
                </span>
              </div>

              <div className="space-y-3">
                <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Approval Rates by Location:
                </div>
                {Object.entries(result.dimensions.geographic.approval_rates || {}).map(([location, rate]) => (
                  <div key={location} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="capitalize">{location}:</span>
                      <span className="font-medium">{(rate * 100).toFixed(1)}%</span>
                    </div>
                    <Progress value={rate * 100} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Institutional Bias */}
        {result?.dimensions?.institutional && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <BarChart3 className="w-5 h-5 text-orange-600" />
                <span>Institutional Bias</span>
              </CardTitle>
              <CardDescription>
                Analysis of approval rates by developer type
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Bias Score:</span>
                <span className={`text-xl font-bold ${getBiasScoreColor(result.dimensions.institutional.bias_score)}`}>
                  {(result.dimensions.institutional.bias_score * 100).toFixed(1)}%
                </span>
              </div>

              <div className="space-y-3">
                <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Approval Rates by Developer Type:
                </div>
                {Object.entries(result.dimensions.institutional.approval_rates || {}).map(([type, rate]) => (
                  <div key={type} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="capitalize">{type}:</span>
                      <span className="font-medium">{(rate * 100).toFixed(1)}%</span>
                    </div>
                    <Progress value={rate * 100} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Economic Bias */}
        {result?.dimensions?.economic && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <BarChart3 className="w-5 h-5 text-blue-600" />
                <span>Economic Bias</span>
              </CardTitle>
              <CardDescription>
                Analysis of approval rates by income targeting
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Bias Score:</span>
                <span className={`text-xl font-bold ${getBiasScoreColor(result.dimensions.economic.bias_score)}`}>
                  {(result.dimensions.economic.bias_score * 100).toFixed(1)}%
                </span>
              </div>

              <div className="space-y-3">
                <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Approval Rates by Income Level:
                </div>
                {Object.entries(result.dimensions.economic.approval_rates || {}).map(([level, rate]) => (
                  <div key={level} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="capitalize">{level}:</span>
                      <span className="font-medium">{(rate * 100).toFixed(1)}%</span>
                    </div>
                    <Progress value={rate * 100} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Recommendations */}
      {result?.recommendations && result.recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recommendations for Bias Mitigation</CardTitle>
            <CardDescription>
              AI-generated suggestions to improve equity and reduce bias
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {result.recommendations.map((rec, index) => (
                <li key={index} className="flex items-start space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                  <span className="text-sm text-slate-700 dark:text-slate-300">{rec}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Footer */}
      <div className="text-xs text-slate-500 dark:text-slate-400 text-center space-y-1">
        <p>Analysis Date: {new Date(result?.analysis_date).toLocaleString()}</p>
        <p>
          This analysis uses historical LIHTC allocation data to identify patterns that may indicate systemic bias.
          AI analysis ensures objectivity in detecting disparities.
        </p>
        <div className="pt-2">
          <Button variant="outline" size="sm" onClick={fetchBiasAnalysis}>
            Refresh Analysis
          </Button>
        </div>
      </div>
    </div>
  );
}

export default BiasDetection;
