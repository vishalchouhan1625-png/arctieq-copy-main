import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Brain,
  TrendingUp,
  Shield,
  CheckCircle2,
  AlertCircle,
  Loader2,
  BarChart3,
  Target,
  Lightbulb,
  Award
} from 'lucide-react';

const IntegratedAnalysis = () => {
  const { token } = useAuth();
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  //Sample project data for testing
  const [projectData, setProjectData] = useState({
    name: 'Riverside Affordable Housing Complex',
    location: 'Portland, OR',
    total_cost: 5000000,
    funding_requested: 2000000,
    units: 50,
    project_type: 'Affordable Housing',
    population_served: 'Low Income Families',
    ami_level: '60',
    developer: 'Portland Housing Development Corp',
    community_impact: 'High'
  });

  const runIntegratedAnalysis = async () => {
    setAnalyzing(true);
    setError(null);

    try {
      const response = await fetch('http://localhost:8000/api/enhanced/integrated-analysis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(projectData)
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Analysis failed');
      }

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const getRiskColor = (riskLevel) => {
    switch (riskLevel?.toLowerCase()) {
      case 'low':
        return 'text-green-600 bg-green-100 dark:bg-green-900/30';
      case 'medium':
        return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30';
      case 'high':
        return 'text-orange-600 bg-orange-100 dark:bg-orange-900/30';
      case 'critical':
        return 'text-red-600 bg-red-100 dark:bg-red-900/30';
      default:
        return 'text-slate-600 bg-slate-100 dark:bg-slate-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-purple-600" />
            Integrated Analysis Dashboard
          </CardTitle>
          <CardDescription>
            Holistic project assessment combining EFS, ML predictions, bias detection, and approval forecasting
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Current Project: <span className="font-medium text-slate-900 dark:text-slate-100">{projectData.name}</span>
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Location: {projectData.location} | Cost: ${(projectData.total_cost / 1000000).toFixed(1)}M | Units: {projectData.units}
            </p>
          </div>

          <Button
            onClick={runIntegratedAnalysis}
            disabled={analyzing}
            className="w-full sm:w-auto"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Brain className="h-4 w-4 mr-2" />
                Run Integrated Analysis
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Results */}
      {result && (
        <>
          {/* Overall Score Card */}
          <Card className="border-2 border-purple-200 dark:border-purple-800">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Award className="h-6 w-6 text-purple-600" />
                  Integrated Assessment Score
                </span>
                <Badge className={getRiskColor(result.overall_risk_level)}>
                  {result.overall_risk_level} Risk
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-6xl font-bold text-purple-600">
                  {result.integrated_score}
                </span>
                <div className="text-right">
                  <p className="text-sm text-slate-600 dark:text-slate-400">out of 100</p>
                  <p className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    {result.recommendation}
                  </p>
                </div>
              </div>

              <Progress value={result.integrated_score} className="h-3" />

              <div className="pt-2 text-sm text-slate-600 dark:text-slate-400">
                Processing Time: {result.performance.processing_time_ms}ms |
                Analyses Run: {result.performance.analyses_run}
              </div>
            </CardContent>
          </Card>

          {/* Component Analyses Grid */}
          <div className="grid md:grid-cols-2 gap-4">
            {/* EFS Analysis */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-blue-600" />
                  EFS Analysis
                  <Badge variant="outline">{result.component_analyses.efs.weight} weight</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-bold text-blue-600">
                    {result.component_analyses.efs.score}
                  </span>
                  <Badge className={getRiskColor(result.component_analyses.efs.risk_level)}>
                    {result.component_analyses.efs.risk_level}
                  </Badge>
                </div>
                <Progress value={result.component_analyses.efs.score} className="h-2" />

                <div className="space-y-1">
                  {Object.entries(result.component_analyses.efs.component_scores).map(([key, value]) => (
                    <div key={key} className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">
                        {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </span>
                      <span className="font-medium">{value}%</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* ML Prediction */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Brain className="h-5 w-5 text-purple-600" />
                  ML Prediction
                  <Badge variant="outline">{result.component_analyses.ml_prediction.weight} weight</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-bold text-purple-600">
                    {result.component_analyses.ml_prediction.score}
                  </span>
                  <Badge variant="outline">
                    {result.component_analyses.ml_prediction.confidence}% confidence
                  </Badge>
                </div>
                <Progress value={result.component_analyses.ml_prediction.score} className="h-2" />

                <div className="pt-2">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Based on {result.component_analyses.ml_prediction.similar_projects} similar projects
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">
                    Using K-Nearest Neighbors algorithm
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Bias Analysis */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Shield className="h-5 w-5 text-green-600" />
                  Bias Analysis
                  <Badge variant="outline">{result.component_analyses.bias_analysis.weight} weight</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-bold text-green-600">
                    {100 - result.component_analyses.bias_analysis.bias_score}
                  </span>
                  <Badge className={result.component_analyses.bias_analysis.has_bias ?
                    'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}>
                    {result.component_analyses.bias_analysis.has_bias ? 'Bias Detected' : 'No Bias'}
                  </Badge>
                </div>
                <Progress value={100 - result.component_analyses.bias_analysis.bias_score} className="h-2" />

                <div className="pt-2">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Equity Score: {100 - result.component_analyses.bias_analysis.bias_score}/100
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">
                    Analyzed across {result.component_analyses.bias_analysis.bias_dimensions.length} dimensions
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Approval Prediction */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Target className="h-5 w-5 text-orange-600" />
                  Approval Forecast
                  <Badge variant="outline">{result.component_analyses.approval_prediction.weight} weight</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-bold text-orange-600">
                    {result.component_analyses.approval_prediction.probability}%
                  </span>
                  <Badge className={result.component_analyses.approval_prediction.probability > 70 ?
                    'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}>
                    {result.component_analyses.approval_prediction.probability > 70 ? 'Likely' : 'Review Needed'}
                  </Badge>
                </div>
                <Progress value={result.component_analyses.approval_prediction.probability} className="h-2" />

                <div className="grid grid-cols-2 gap-2 pt-2 text-sm">
                  <div>
                    <p className="text-slate-600 dark:text-slate-400">Success Factors</p>
                    <p className="font-bold text-green-600">
                      {result.component_analyses.approval_prediction.success_factors_count}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-600 dark:text-slate-400">Risk Factors</p>
                    <p className="font-bold text-red-600">
                      {result.component_analyses.approval_prediction.risk_factors_count}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Insights Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-yellow-600" />
                Key Insights & Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Key Strengths */}
              {result.insights.key_strengths.length > 0 && (
                <div>
                  <h4 className="font-medium text-green-700 dark:text-green-400 mb-2 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    Key Strengths
                  </h4>
                  <ul className="space-y-1">
                    {result.insights.key_strengths.map((strength, idx) => (
                      <li key={idx} className="text-sm text-slate-700 dark:text-slate-300 flex items-start gap-2">
                        <span className="text-green-600 mt-0.5">✓</span>
                        <span>{strength}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Key Concerns */}
              {result.insights.key_concerns.length > 0 && (
                <div>
                  <h4 className="font-medium text-orange-700 dark:text-orange-400 mb-2 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" />
                    Areas for Improvement
                  </h4>
                  <ul className="space-y-1">
                    {result.insights.key_concerns.map((concern, idx) => (
                      <li key={idx} className="text-sm text-slate-700 dark:text-slate-300 flex items-start gap-2">
                        <span className="text-orange-600 mt-0.5">!</span>
                        <span>{concern}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Priority Actions */}
              {result.insights.priority_actions.length > 0 && (
                <div>
                  <h4 className="font-medium text-blue-700 dark:text-blue-400 mb-2 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Priority Actions
                  </h4>
                  <ul className="space-y-2">
                    {result.insights.priority_actions.slice(0, 5).map((action, idx) => (
                      <li key={idx} className="text-sm text-slate-700 dark:text-slate-300 p-2 bg-blue-50 dark:bg-blue-900/20 rounded">
                        <span className="font-medium">#{idx + 1}:</span> {action.text || action.recommendation || action.factor || action}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Metadata */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-slate-600 dark:text-slate-400">
                <div>
                  <p className="font-medium">Algorithm Version</p>
                  <p>{result.metadata.algorithm_version}</p>
                </div>
                <div>
                  <p className="font-medium">Analysis Time</p>
                  <p>{new Date(result.metadata.timestamp).toLocaleTimeString()}</p>
                </div>
                <div>
                  <p className="font-medium">Processing Time</p>
                  <p>{result.performance.processing_time_ms}ms</p>
                </div>
                <div>
                  <p className="font-medium">Analyses Run</p>
                  <p>{result.performance.analyses_run} algorithms</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default IntegratedAnalysis;
