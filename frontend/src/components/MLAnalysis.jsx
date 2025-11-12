import { useState, useEffect } from 'react';
import { Loader2, Brain, AlertCircle, CheckCircle, TrendingUp, MessageSquare, Target, BarChart3, Zap, Shield, Lightbulb, ThumbsUp } from 'lucide-react';

/**
 * ML Analysis Component
 *
 * Comprehensive interface for all 8 Machine Learning features:
 * - ML-001: EFS Score Prediction
 * - ML-002: NLP Text Analysis
 * - ML-003: Anomaly Detection
 * - ML-004: Bias Detection
 * - ML-005: Recommendation Optimization
 * - ML-006: Predictive Analytics (Approval)
 * - ML-007: Continuous Learning (Performance)
 * - ML-008: Explainable AI (XAI)
 *
 * Session: 18
 */
function MLAnalysis() {
  const [activeTab, setActiveTab] = useState('efs-prediction');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // ML-001: EFS Prediction State
  const [efsInput, setEfsInput] = useState({
    units: 100,
    lihtc_amount: 5000000,
    median_income_ratio: 0.6,
    developer_capacity: 0.8,
    community_support: 0.75
  });
  const [efsPrediction, setEfsPrediction] = useState(null);
  const [efsExplanation, setEfsExplanation] = useState(null);

  // ML-002: NLP Text Analysis State
  const [nlpText, setNlpText] = useState('');
  const [nlpAnalysis, setNlpAnalysis] = useState(null);

  // ML-007: Model Performance State
  const [modelPerformance, setModelPerformance] = useState(null);

  // ML-003: Anomaly Detection State
  const [anomalyProjects, setAnomalyProjects] = useState([]);
  const [anomalyResults, setAnomalyResults] = useState(null);

  // ML-004: Bias Detection State
  const [biasProjects, setBiasProjects] = useState([]);
  const [biasResults, setBiasResults] = useState(null);

  // ML-005: Recommendation Optimization State
  const [recommendationProject, setRecommendationProject] = useState({
    efs_score: 65,
    units: 100,
    lihtc_amount: 5000000,
    location: 'Downtown',
    target_demographic: 'Low-income families'
  });
  const [recommendationResults, setRecommendationResults] = useState(null);

  // ML-006: Approval Prediction State
  const [approvalProject, setApprovalProject] = useState({
    efs_score: 72,
    units: 100,
    lihtc_amount: 5000000,
    developer_capacity: 0.8,
    community_support: 0.75,
    median_income_ratio: 0.6
  });
  const [approvalPrediction, setApprovalPrediction] = useState(null);

  // Load model performance on component mount
  useEffect(() => {
    loadModelPerformance();
  }, []);

  const loadModelPerformance = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/ml/performance');
      const data = await response.json();
      if (data.success) {
        setModelPerformance(data.performance);
      }
    } catch (err) {
      console.error('Failed to load model performance:', err);
    }
  };

  // ML-001: Predict EFS Score
  const predictEFS = async () => {
    setLoading(true);
    setError(null);

    try {
      // Create sample historical projects for prediction
      const historicalProjects = [
        { units: 80, lihtc_amount: 4000000, median_income_ratio: 0.55, developer_capacity: 0.75, community_support: 0.7, efs_score: 65, name: 'Project A' },
        { units: 120, lihtc_amount: 6000000, median_income_ratio: 0.65, developer_capacity: 0.85, community_support: 0.8, efs_score: 78, name: 'Project B' },
        { units: 90, lihtc_amount: 4500000, median_income_ratio: 0.6, developer_capacity: 0.8, community_support: 0.75, efs_score: 72, name: 'Project C' },
        { units: 110, lihtc_amount: 5500000, median_income_ratio: 0.62, developer_capacity: 0.82, community_support: 0.77, efs_score: 75, name: 'Project D' },
        { units: 95, lihtc_amount: 4800000, median_income_ratio: 0.58, developer_capacity: 0.78, community_support: 0.72, efs_score: 70, name: 'Project E' }
      ];

      const response = await fetch('http://localhost:8000/api/ml/predict-efs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_features: efsInput,
          historical_projects: historicalProjects
        })
      });

      const data = await response.json();

      if (data.success) {
        setEfsPrediction(data.prediction);

        // Get explanation for the prediction (ML-008)
        const explainResponse = await fetch('http://localhost:8000/api/ml/explain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prediction_type: 'efs',
            prediction_result: data.prediction,
            project: efsInput
          })
        });

        const explainData = await explainResponse.json();
        if (explainData.success) {
          setEfsExplanation(explainData.explanation);
        }
      } else {
        setError(data.error || 'Failed to predict EFS score');
      }
    } catch (err) {
      setError('Network error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // ML-002: Analyze Text with NLP
  const analyzeText = async () => {
    if (!nlpText.trim()) {
      setError('Please enter text to analyze');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('http://localhost:8000/api/ml/analyze-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: nlpText,
          type: 'project_description'
        })
      });

      const data = await response.json();

      if (data.success) {
        setNlpAnalysis(data.analysis);
      } else {
        setError(data.error || 'Failed to analyze text');
      }
    } catch (err) {
      setError('Network error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadSampleText = () => {
    setNlpText(
      'Our affordable housing project will provide 100 units for low-income families in Oakland, CA. ' +
      'The project demonstrates strong community support and excellent developer capacity. ' +
      'We have secured $5 million in LIHTC funding to create sustainable, quality housing. ' +
      'This innovative project will benefit the community through improved living conditions and economic opportunity.'
    );
  };

  // ML-003: Detect Anomalies
  const detectAnomalies = async () => {
    if (anomalyProjects.length === 0) {
      // Load sample anomaly data
      loadSampleAnomalyData();
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('http://localhost:8000/api/ml/detect-anomalies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projects: anomalyProjects,
          score_key: 'efs_score'
        })
      });

      const data = await response.json();

      if (data.success) {
        setAnomalyResults(data.result);
      } else {
        setError(data.error || 'Failed to detect anomalies');
      }
    } catch (err) {
      setError('Network error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadSampleAnomalyData = () => {
    const sampleProjects = [
      { id: 1, name: 'Project A', efs_score: 65, units: 80, lihtc_amount: 4000000 },
      { id: 2, name: 'Project B', efs_score: 72, units: 100, lihtc_amount: 5000000 },
      { id: 3, name: 'Project C', efs_score: 95, units: 120, lihtc_amount: 8000000 },  // Anomaly: Very high score
      { id: 4, name: 'Project D', efs_score: 68, units: 90, lihtc_amount: 4500000 },
      { id: 5, name: 'Project E', efs_score: 70, units: 95, lihtc_amount: 4800000 },
      { id: 6, name: 'Project F', efs_score: 25, units: 50, lihtc_amount: 2000000 },  // Anomaly: Very low score
      { id: 7, name: 'Project G', efs_score: 75, units: 110, lihtc_amount: 5500000 },
      { id: 8, name: 'Project H', efs_score: 67, units: 85, lihtc_amount: 4200000 }
    ];
    setAnomalyProjects(sampleProjects);
    // Auto-detect after loading
    setTimeout(() => detectAnomalies(), 100);
  };

  // ML-004: Detect Bias
  const detectBias = async () => {
    if (biasProjects.length === 0) {
      // Load sample bias data
      loadSampleBiasData();
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('http://localhost:8000/api/ml/detect-bias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projects: biasProjects,
          demographic_key: 'target_demographic'
        })
      });

      const data = await response.json();

      if (data.success) {
        setBiasResults(data.result);
      } else {
        setError(data.error || 'Failed to detect bias');
      }
    } catch (err) {
      setError('Network error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadSampleBiasData = () => {
    const sampleProjects = [
      { id: 1, name: 'Downtown A', target_demographic: 'Low-income families', efs_score: 75 },
      { id: 2, name: 'Downtown B', target_demographic: 'Low-income families', efs_score: 78 },
      { id: 3, name: 'Downtown C', target_demographic: 'Low-income families', efs_score: 72 },
      { id: 4, name: 'Suburban A', target_demographic: 'Seniors', efs_score: 85 },
      { id: 5, name: 'Suburban B', target_demographic: 'Seniors', efs_score: 88 },
      { id: 6, name: 'Suburban C', target_demographic: 'Seniors', efs_score: 90 },
      { id: 7, name: 'Urban A', target_demographic: 'Veterans', efs_score: 65 },
      { id: 8, name: 'Urban B', target_demographic: 'Veterans', efs_score: 62 },
      { id: 9, name: 'Urban C', target_demographic: 'Veterans', efs_score: 68 }
    ];
    setBiasProjects(sampleProjects);
    // Auto-detect after loading
    setTimeout(() => detectBias(), 100);
  };

  // ML-005: Optimize Recommendations
  const optimizeRecommendations = async () => {
    setLoading(true);
    setError(null);

    try {
      const historicalProjects = [
        { efs_score: 75, units: 100, lihtc_amount: 5000000, approved: true },
        { efs_score: 82, units: 120, lihtc_amount: 6000000, approved: true },
        { efs_score: 88, units: 150, lihtc_amount: 7500000, approved: true },
        { efs_score: 65, units: 80, lihtc_amount: 4000000, approved: false },
        { efs_score: 70, units: 90, lihtc_amount: 4500000, approved: true }
      ];

      const response = await fetch('http://localhost:8000/api/ml/optimize-recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project: recommendationProject,
          historical_projects: historicalProjects,
          context: { budget_constrained: false, timeline_priority: 'medium' }
        })
      });

      const data = await response.json();

      if (data.success) {
        setRecommendationResults(data.result);
      } else {
        setError(data.error || 'Failed to optimize recommendations');
      }
    } catch (err) {
      setError('Network error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // ML-006: Predict Approval
  const predictApproval = async () => {
    setLoading(true);
    setError(null);

    try {
      const historicalProjects = [
        { efs_score: 75, units: 100, lihtc_amount: 5000000, developer_capacity: 0.8, community_support: 0.75, median_income_ratio: 0.6, approved: true },
        { efs_score: 82, units: 120, lihtc_amount: 6000000, developer_capacity: 0.85, community_support: 0.8, median_income_ratio: 0.65, approved: true },
        { efs_score: 88, units: 150, lihtc_amount: 7500000, developer_capacity: 0.9, community_support: 0.85, median_income_ratio: 0.7, approved: true },
        { efs_score: 65, units: 80, lihtc_amount: 4000000, developer_capacity: 0.7, community_support: 0.65, median_income_ratio: 0.55, approved: false },
        { efs_score: 58, units: 70, lihtc_amount: 3500000, developer_capacity: 0.65, community_support: 0.6, median_income_ratio: 0.5, approved: false },
        { efs_score: 70, units: 90, lihtc_amount: 4500000, developer_capacity: 0.75, community_support: 0.7, median_income_ratio: 0.58, approved: true },
        { efs_score: 78, units: 110, lihtc_amount: 5500000, developer_capacity: 0.82, community_support: 0.78, median_income_ratio: 0.62, approved: true },
        { efs_score: 92, units: 160, lihtc_amount: 8000000, developer_capacity: 0.92, community_support: 0.9, median_income_ratio: 0.75, approved: true },
        { efs_score: 62, units: 75, lihtc_amount: 3800000, developer_capacity: 0.68, community_support: 0.62, median_income_ratio: 0.52, approved: false },
        { efs_score: 85, units: 130, lihtc_amount: 6500000, developer_capacity: 0.88, community_support: 0.82, median_income_ratio: 0.68, approved: true }
      ];

      const response = await fetch('http://localhost:8000/api/ml/predict-approval', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project: approvalProject,
          historical_projects: historicalProjects
        })
      });

      const data = await response.json();

      if (data.success) {
        setApprovalPrediction(data.prediction);
      } else {
        setError(data.error || 'Failed to predict approval');
      }
    } catch (err) {
      setError('Network error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'efs-prediction', label: 'EFS Prediction', icon: TrendingUp, feature: 'ML-001' },
    { id: 'text-analysis', label: 'Text Analysis', icon: MessageSquare, feature: 'ML-002' },
    { id: 'anomaly-detection', label: 'Anomaly Detection', icon: Zap, feature: 'ML-003' },
    { id: 'bias-detection', label: 'Bias Detection', icon: Shield, feature: 'ML-004' },
    { id: 'recommendations', label: 'Recommendations', icon: Lightbulb, feature: 'ML-005' },
    { id: 'approval-prediction', label: 'Approval Prediction', icon: ThumbsUp, feature: 'ML-006' },
    { id: 'performance', label: 'Model Performance', icon: BarChart3, feature: 'ML-007' }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Brain className="w-8 h-8 text-purple-600" />
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Machine Learning Analysis
            </h1>
          </div>
          <p className="text-gray-600 dark:text-gray-400">
            AI-powered predictions, text analysis, and explainable insights
          </p>
        </div>

        {/* Feature Tabs */}
        <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex gap-4 overflow-x-auto">
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    flex items-center gap-2 px-4 py-3 border-b-2 font-medium whitespace-nowrap
                    ${activeTab === tab.id
                      ? 'border-purple-600 text-purple-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }
                  `}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-purple-100 text-purple-700">
                    {tab.feature}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-red-900">Error</h3>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        )}

        {/* Tab Content */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          {/* ML-001: EFS Prediction Tab */}
          {activeTab === 'efs-prediction' && (
            <div>
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  EFS Score Prediction
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Predict Equity Friction Score using K-Nearest Neighbors machine learning
                </p>
              </div>

              {/* Input Form */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Units
                  </label>
                  <input
                    type="number"
                    value={efsInput.units}
                    onChange={(e) => setEfsInput({ ...efsInput, units: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    LIHTC Amount ($)
                  </label>
                  <input
                    type="number"
                    value={efsInput.lihtc_amount}
                    onChange={(e) => setEfsInput({ ...efsInput, lihtc_amount: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Developer Capacity (0-1)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="1"
                    value={efsInput.developer_capacity}
                    onChange={(e) => setEfsInput({ ...efsInput, developer_capacity: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Community Support (0-1)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="1"
                    value={efsInput.community_support}
                    onChange={(e) => setEfsInput({ ...efsInput, community_support: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
              </div>

              <button
                onClick={predictEFS}
                disabled={loading}
                className="w-full md:w-auto px-6 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Predicting...
                  </>
                ) : (
                  <>
                    <Target className="w-5 h-5" />
                    Predict EFS Score
                  </>
                )}
              </button>

              {/* Prediction Results */}
              {efsPrediction && (
                <div className="mt-6 space-y-4">
                  <div className="p-6 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        Predicted EFS Score
                      </h3>
                      <CheckCircle className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-5xl font-bold text-purple-600">
                        {efsPrediction.predicted_score}
                      </span>
                      <span className="text-2xl text-gray-500">/100</span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Confidence</p>
                        <p className="text-xl font-semibold text-gray-900 dark:text-white">
                          {(efsPrediction.confidence * 100).toFixed(1)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Method</p>
                        <p className="text-xl font-semibold text-gray-900 dark:text-white">
                          K-NN
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Explainable AI (ML-008) */}
                  {efsExplanation && (
                    <div className="p-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                        🤖 Explainable AI - How was this calculated?
                      </h3>
                      <p className="text-gray-700 dark:text-gray-300 mb-4">
                        {efsExplanation.summary}
                      </p>

                      <div className="mb-4">
                        <h4 className="font-medium text-gray-900 dark:text-white mb-2">
                          Decision Path:
                        </h4>
                        <ol className="list-decimal list-inside space-y-1 text-sm text-gray-600 dark:text-gray-400">
                          {efsExplanation.decision_path?.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ol>
                      </div>

                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-white mb-2">
                          Limitations:
                        </h4>
                        <ul className="list-disc list-inside space-y-1 text-sm text-gray-600 dark:text-gray-400">
                          {efsExplanation.limitations?.map((limitation, idx) => (
                            <li key={idx}>{limitation}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ML-002: Text Analysis Tab */}
          {activeTab === 'text-analysis' && (
            <div>
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  NLP Text Analysis
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Analyze application text for readability, sentiment, quality, and key terms
                </p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Project Description
                </label>
                <textarea
                  value={nlpText}
                  onChange={(e) => setNlpText(e.target.value)}
                  rows={6}
                  placeholder="Enter your project description here..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>

              <div className="flex gap-3 mb-6">
                <button
                  onClick={analyzeText}
                  disabled={loading}
                  className="px-6 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Brain className="w-5 h-5" />
                      Analyze Text
                    </>
                  )}
                </button>
                <button
                  onClick={loadSampleText}
                  className="px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg font-medium hover:bg-gray-300 dark:hover:bg-gray-600"
                >
                  Load Sample
                </button>
              </div>

              {/* NLP Results */}
              {nlpAnalysis && (
                <div className="space-y-4">
                  {/* Quality Score */}
                  <div className="p-6 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-lg border border-green-200 dark:border-green-800">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                      Overall Quality
                    </h3>
                    <div className="flex items-center gap-4">
                      <div className="text-4xl font-bold text-green-600">
                        {nlpAnalysis.quality.score}/100
                      </div>
                      <div>
                        <p className="text-xl font-semibold text-gray-900 dark:text-white">
                          {nlpAnalysis.quality.grade}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Text Quality Assessment
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Statistics Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <p className="text-sm text-gray-600 dark:text-gray-400">Words</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {nlpAnalysis.text_statistics.word_count}
                      </p>
                    </div>
                    <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <p className="text-sm text-gray-600 dark:text-gray-400">Sentences</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {nlpAnalysis.text_statistics.sentence_count}
                      </p>
                    </div>
                    <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <p className="text-sm text-gray-600 dark:text-gray-400">Readability</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {nlpAnalysis.readability.score}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {nlpAnalysis.readability.difficulty}
                      </p>
                    </div>
                    <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <p className="text-sm text-gray-600 dark:text-gray-400">Sentiment</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white capitalize">
                        {nlpAnalysis.sentiment.overall}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {nlpAnalysis.sentiment.positive_words} positive words
                      </p>
                    </div>
                  </div>

                  {/* Key Terms */}
                  {nlpAnalysis.key_terms && nlpAnalysis.key_terms.length > 0 && (
                    <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                      <h4 className="font-medium text-gray-900 dark:text-white mb-3">
                        Key Terms
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {nlpAnalysis.key_terms.map((term, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1 bg-purple-100 dark:bg-purple-800 text-purple-700 dark:text-purple-300 rounded-full text-sm"
                          >
                            {term.term} ({term.frequency})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recommendations */}
                  {nlpAnalysis.recommendations && nlpAnalysis.recommendations.length > 0 && (
                    <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                      <h4 className="font-medium text-gray-900 dark:text-white mb-3">
                        💡 Recommendations
                      </h4>
                      <ul className="space-y-2">
                        {nlpAnalysis.recommendations.map((rec, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                            <span className="text-yellow-600 mt-0.5">•</span>
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ML-003: Anomaly Detection Tab */}
          {activeTab === 'anomaly-detection' && (
            <div>
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  Anomaly Detection
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Detect statistical outliers and unusual patterns in project scores
                </p>
              </div>

              <button
                onClick={detectAnomalies}
                disabled={loading}
                className="mb-6 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Detecting Anomalies...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    {anomalyProjects.length === 0 ? 'Load Sample & Detect' : 'Detect Anomalies'}
                  </>
                )}
              </button>

              {anomalyResults && (
                <div className="space-y-6">
                  {/* Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                      <div className="text-sm text-purple-600 dark:text-purple-400 mb-1">Total Projects</div>
                      <div className="text-2xl font-bold text-gray-900 dark:text-white">
                        {anomalyResults.total_projects}
                      </div>
                    </div>
                    <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                      <div className="text-sm text-red-600 dark:text-red-400 mb-1">Anomalies Found</div>
                      <div className="text-2xl font-bold text-gray-900 dark:text-white">
                        {anomalyResults.anomaly_count}
                      </div>
                    </div>
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <div className="text-sm text-blue-600 dark:text-blue-400 mb-1">Anomaly Rate</div>
                      <div className="text-2xl font-bold text-gray-900 dark:text-white">
                        {anomalyResults.anomaly_rate}%
                      </div>
                    </div>
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <div className="text-sm text-green-600 dark:text-green-400 mb-1">Method</div>
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        Z-Score + IQR
                      </div>
                    </div>
                  </div>

                  {/* Statistics */}
                  {anomalyResults.statistics && (
                    <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Statistical Distribution</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">Mean</div>
                          <div className="text-lg font-medium text-gray-900 dark:text-white">
                            {anomalyResults.statistics.mean?.toFixed(1)}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">Median</div>
                          <div className="text-lg font-medium text-gray-900 dark:text-white">
                            {anomalyResults.statistics.median?.toFixed(1)}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">Std Dev</div>
                          <div className="text-lg font-medium text-gray-900 dark:text-white">
                            {anomalyResults.statistics.std_dev?.toFixed(1)}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">Range</div>
                          <div className="text-lg font-medium text-gray-900 dark:text-white">
                            {anomalyResults.statistics.min?.toFixed(0)} - {anomalyResults.statistics.max?.toFixed(0)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Anomalous Projects */}
                  {anomalyResults.anomalous_projects && anomalyResults.anomalous_projects.length > 0 && (
                    <div className="p-6 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
                        🚨 Anomalous Projects
                      </h3>
                      <div className="space-y-3">
                        {anomalyResults.anomalous_projects.map((project, idx) => (
                          <div key={idx} className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-red-300 dark:border-red-700">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <div className="font-medium text-gray-900 dark:text-white">
                                  {project.name || `Project ${project.id}`}
                                </div>
                                <div className="text-sm text-gray-600 dark:text-gray-400">
                                  EFS Score: {project.efs_score}
                                </div>
                              </div>
                              <span className="px-2 py-1 text-xs font-medium rounded bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300">
                                Anomaly
                              </span>
                            </div>
                            <div className="text-sm text-gray-700 dark:text-gray-300">
                              Reason: {project.reason}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recommendations */}
                  {anomalyResults.recommendations && anomalyResults.recommendations.length > 0 && (
                    <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                      <h4 className="font-medium text-gray-900 dark:text-white mb-3">
                        💡 Recommendations
                      </h4>
                      <ul className="space-y-2">
                        {anomalyResults.recommendations.map((rec, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                            <span className="text-yellow-600 mt-0.5">•</span>
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ML-004: Bias Detection Tab */}
          {activeTab === 'bias-detection' && (
            <div>
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  Automated Bias Recognition
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Detect systematic bias patterns across demographic groups using the 80% rule
                </p>
              </div>

              <button
                onClick={detectBias}
                disabled={loading}
                className="mb-6 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Detecting Bias...
                  </>
                ) : (
                  <>
                    <Shield className="w-4 h-4" />
                    {biasProjects.length === 0 ? 'Load Sample & Analyze' : 'Detect Bias Patterns'}
                  </>
                )}
              </button>

              {biasResults && (
                <div className="space-y-6">
                  {/* Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                      <div className="text-sm text-purple-600 dark:text-purple-400 mb-1">Total Projects</div>
                      <div className="text-2xl font-bold text-gray-900 dark:text-white">
                        {biasResults.total_projects}
                      </div>
                    </div>
                    <div className={`p-4 rounded-lg border ${biasResults.bias_detected ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' : 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'}`}>
                      <div className={`text-sm mb-1 ${biasResults.bias_detected ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                        Bias Detected
                      </div>
                      <div className="text-2xl font-bold text-gray-900 dark:text-white">
                        {biasResults.bias_detected ? 'Yes' : 'No'}
                      </div>
                    </div>
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <div className="text-sm text-blue-600 dark:text-blue-400 mb-1">Patterns Found</div>
                      <div className="text-2xl font-bold text-gray-900 dark:text-white">
                        {biasResults.pattern_count}
                      </div>
                    </div>
                    <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                      <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Method</div>
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        80% Rule
                      </div>
                    </div>
                  </div>

                  {/* Group Analysis */}
                  {biasResults.group_analysis && biasResults.group_analysis.length > 0 && (
                    <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Group Analysis</h3>
                      <div className="space-y-3">
                        {biasResults.group_analysis.map((group, idx) => (
                          <div key={idx} className="p-4 bg-white dark:bg-gray-700 rounded-lg">
                            <div className="flex justify-between items-center mb-2">
                              <div className="font-medium text-gray-900 dark:text-white">
                                {group.group}
                              </div>
                              <div className="text-lg font-bold text-gray-900 dark:text-white">
                                {group.avg_score?.toFixed(1)}
                              </div>
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              Count: {group.count} projects | Z-Score: {group.z_score?.toFixed(2)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Bias Patterns */}
                  {biasResults.bias_patterns && biasResults.bias_patterns.length > 0 && (
                    <div className="p-6 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
                        ⚠️ Bias Patterns Detected
                      </h3>
                      <div className="space-y-4">
                        {biasResults.bias_patterns.map((pattern, idx) => (
                          <div key={idx} className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-red-300 dark:border-red-700">
                            <div className="font-medium text-gray-900 dark:text-white mb-2">
                              {pattern.pattern_type}
                            </div>
                            <div className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                              {pattern.description}
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              Severity: {pattern.severity} | Impact Ratio: {pattern.impact_ratio?.toFixed(2)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recommendations */}
                  {biasResults.recommendations && biasResults.recommendations.length > 0 && (
                    <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                      <h4 className="font-medium text-gray-900 dark:text-white mb-3">
                        💡 Recommendations
                      </h4>
                      <ul className="space-y-2">
                        {biasResults.recommendations.map((rec, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                            <span className="text-yellow-600 mt-0.5">•</span>
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ML-005: Recommendation Optimization Tab */}
          {activeTab === 'recommendations' && (
            <div>
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  Recommendation Optimization
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Get AI-powered recommendations to improve project scores using collaborative filtering
                </p>
              </div>

              {/* Input Form */}
              <div className="mb-6 p-6 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                <h3 className="font-medium text-gray-900 dark:text-white mb-4">Project Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Current EFS Score
                    </label>
                    <input
                      type="number"
                      value={recommendationProject.efs_score}
                      onChange={(e) => setRecommendationProject({...recommendationProject, efs_score: parseFloat(e.target.value)})}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Units
                    </label>
                    <input
                      type="number"
                      value={recommendationProject.units}
                      onChange={(e) => setRecommendationProject({...recommendationProject, units: parseInt(e.target.value)})}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      LIHTC Amount ($)
                    </label>
                    <input
                      type="number"
                      value={recommendationProject.lihtc_amount}
                      onChange={(e) => setRecommendationProject({...recommendationProject, lihtc_amount: parseFloat(e.target.value)})}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Location
                    </label>
                    <input
                      type="text"
                      value={recommendationProject.location}
                      onChange={(e) => setRecommendationProject({...recommendationProject, location: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={optimizeRecommendations}
                disabled={loading}
                className="mb-6 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Optimizing...
                  </>
                ) : (
                  <>
                    <Lightbulb className="w-4 h-4" />
                    Get Recommendations
                  </>
                )}
              </button>

              {recommendationResults && (
                <div className="space-y-6">
                  {/* Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                      <div className="text-sm text-purple-600 dark:text-purple-400 mb-1">Total Recommendations</div>
                      <div className="text-2xl font-bold text-gray-900 dark:text-white">
                        {recommendationResults.total_recommendations}
                      </div>
                    </div>
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <div className="text-sm text-blue-600 dark:text-blue-400 mb-1">Score Gap</div>
                      <div className="text-2xl font-bold text-gray-900 dark:text-white">
                        {recommendationResults.analysis?.score_gap?.toFixed(1)} pts
                      </div>
                    </div>
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <div className="text-sm text-green-600 dark:text-green-400 mb-1">Method</div>
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        Hybrid ML
                      </div>
                    </div>
                  </div>

                  {/* Recommendations */}
                  {recommendationResults.recommendations && recommendationResults.recommendations.length > 0 && (
                    <div className="space-y-4">
                      {recommendationResults.recommendations.map((rec, idx) => (
                        <div key={idx} className={`p-6 rounded-lg border ${
                          rec.priority === 'high' ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' :
                          rec.priority === 'medium' ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800' :
                          'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
                        }`}>
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <div className="font-semibold text-gray-900 dark:text-white mb-1">
                                {rec.recommendation}
                              </div>
                              <div className="text-sm text-gray-600 dark:text-gray-400">
                                {rec.reasoning}
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <span className={`px-3 py-1 text-xs font-medium rounded ${
                                rec.priority === 'high' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300' :
                                rec.priority === 'medium' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300' :
                                'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                              }`}>
                                {rec.priority}
                              </span>
                              <span className="text-sm text-gray-600 dark:text-gray-400">
                                Confidence: {(rec.confidence * 100).toFixed(0)}%
                              </span>
                            </div>
                          </div>
                          {rec.suggested_actions && rec.suggested_actions.length > 0 && (
                            <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                              <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Suggested Actions:
                              </div>
                              <ul className="space-y-1">
                                {rec.suggested_actions.map((action, aidx) => (
                                  <li key={aidx} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                                    <span className="text-purple-600 mt-0.5">→</span>
                                    {action}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ML-006: Approval Prediction Tab */}
          {activeTab === 'approval-prediction' && (
            <div>
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  Approval Likelihood Prediction
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Predict project approval probability using historical patterns and risk analysis
                </p>
              </div>

              {/* Input Form */}
              <div className="mb-6 p-6 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                <h3 className="font-medium text-gray-900 dark:text-white mb-4">Project Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      EFS Score
                    </label>
                    <input
                      type="number"
                      value={approvalProject.efs_score}
                      onChange={(e) => setApprovalProject({...approvalProject, efs_score: parseFloat(e.target.value)})}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Units
                    </label>
                    <input
                      type="number"
                      value={approvalProject.units}
                      onChange={(e) => setApprovalProject({...approvalProject, units: parseInt(e.target.value)})}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      LIHTC Amount ($)
                    </label>
                    <input
                      type="number"
                      value={approvalProject.lihtc_amount}
                      onChange={(e) => setApprovalProject({...approvalProject, lihtc_amount: parseFloat(e.target.value)})}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Developer Capacity (0-1)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="1"
                      value={approvalProject.developer_capacity}
                      onChange={(e) => setApprovalProject({...approvalProject, developer_capacity: parseFloat(e.target.value)})}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Community Support (0-1)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="1"
                      value={approvalProject.community_support}
                      onChange={(e) => setApprovalProject({...approvalProject, community_support: parseFloat(e.target.value)})}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Median Income Ratio (0-1)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="1"
                      value={approvalProject.median_income_ratio}
                      onChange={(e) => setApprovalProject({...approvalProject, median_income_ratio: parseFloat(e.target.value)})}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={predictApproval}
                disabled={loading}
                className="mb-6 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Predicting...
                  </>
                ) : (
                  <>
                    <ThumbsUp className="w-4 h-4" />
                    Predict Approval
                  </>
                )}
              </button>

              {approvalPrediction && (
                <div className="space-y-6">
                  {/* Probability Display */}
                  <div className="p-8 bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                    <div className="text-center">
                      <div className="text-sm text-purple-600 dark:text-purple-400 mb-2">Approval Probability</div>
                      <div className="text-6xl font-bold text-purple-600 dark:text-purple-400 mb-4">
                        {(approvalPrediction.approval_probability * 100).toFixed(1)}%
                      </div>
                      <div className="inline-block px-4 py-2 rounded-full text-sm font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300">
                        {approvalPrediction.outcome_prediction?.replace('_', ' ').toUpperCase()}
                      </div>
                      <div className="mt-4 text-sm text-gray-700 dark:text-gray-300">
                        {approvalPrediction.recommendation}
                      </div>
                    </div>
                  </div>

                  {/* Risk Factors */}
                  {approvalPrediction.risk_factors && approvalPrediction.risk_factors.length > 0 && (
                    <div className="p-6 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
                        ⚠️ Risk Factors
                      </h3>
                      <div className="space-y-3">
                        {approvalPrediction.risk_factors.map((risk, idx) => (
                          <div key={idx} className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-red-300 dark:border-red-700">
                            <div className="flex justify-between items-start mb-2">
                              <div className="font-medium text-gray-900 dark:text-white">
                                {risk.factor.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                              </div>
                              <span className={`px-2 py-1 text-xs font-medium rounded ${
                                risk.severity === 'high' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300' :
                                'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300'
                              }`}>
                                {risk.severity}
                              </span>
                            </div>
                            <div className="text-sm text-gray-700 dark:text-gray-300 mb-1">
                              {risk.description}
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              Impact: {(risk.impact * 100).toFixed(0)}%
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Success Indicators */}
                  {approvalPrediction.success_indicators && approvalPrediction.success_indicators.length > 0 && (
                    <div className="p-6 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
                        ✅ Success Indicators
                      </h3>
                      <div className="space-y-3">
                        {approvalPrediction.success_indicators.map((indicator, idx) => (
                          <div key={idx} className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-green-300 dark:border-green-700">
                            <div className="flex justify-between items-start mb-2">
                              <div className="font-medium text-gray-900 dark:text-white">
                                {indicator.factor.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                              </div>
                              <span className="px-2 py-1 text-xs font-medium rounded bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">
                                {indicator.strength}
                              </span>
                            </div>
                            <div className="text-sm text-gray-700 dark:text-gray-300 mb-1">
                              {indicator.description}
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              Impact: +{(indicator.impact * 100).toFixed(0)}%
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Analysis Details */}
                  {approvalPrediction.analysis && (
                    <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Analysis Details</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <div className="text-gray-600 dark:text-gray-400">Confidence</div>
                          <div className="font-medium text-gray-900 dark:text-white">
                            {(approvalPrediction.confidence * 100).toFixed(1)}%
                          </div>
                        </div>
                        <div>
                          <div className="text-gray-600 dark:text-gray-400">Historical Projects</div>
                          <div className="font-medium text-gray-900 dark:text-white">
                            {approvalPrediction.analysis.historical_projects_analyzed}
                          </div>
                        </div>
                        <div>
                          <div className="text-gray-600 dark:text-gray-400">Approved</div>
                          <div className="font-medium text-gray-900 dark:text-white">
                            {approvalPrediction.analysis.approved_projects}
                          </div>
                        </div>
                        <div>
                          <div className="text-gray-600 dark:text-gray-400">Rejected</div>
                          <div className="font-medium text-gray-900 dark:text-white">
                            {approvalPrediction.analysis.rejected_projects}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ML-007: Model Performance Tab */}
          {activeTab === 'performance' && (
            <div>
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  Model Performance & Continuous Learning
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Track ML model accuracy and performance metrics over time
                </p>
              </div>

              {modelPerformance ? (
                <div className="space-y-6">
                  {/* Learning Status */}
                  <div className="p-6 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                      Learning Status
                    </h3>
                    <p className="text-gray-700 dark:text-gray-300 mb-4">
                      {modelPerformance.learning_status}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Total feedback entries: <span className="font-semibold">{modelPerformance.total_feedback_entries}</span>
                    </p>
                  </div>

                  {/* Model Performance Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* EFS Model */}
                    <div className="p-6 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-4">
                        EFS Prediction Model
                      </h4>
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Status</p>
                          <p className={`text-lg font-semibold ${
                            modelPerformance.models.efs_prediction.status === 'Excellent' ? 'text-green-600' :
                            modelPerformance.models.efs_prediction.status === 'Good' ? 'text-blue-600' :
                            'text-gray-600'
                          }`}>
                            {modelPerformance.models.efs_prediction.status}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Mean Absolute Error</p>
                          <p className="text-lg font-semibold text-gray-900 dark:text-white">
                            {modelPerformance.models.efs_prediction.mean_absolute_error}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Accuracy (±5 points)</p>
                          <p className="text-lg font-semibold text-gray-900 dark:text-white">
                            {modelPerformance.models.efs_prediction.accuracy_within_5_points}%
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Approval Model */}
                    <div className="p-6 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-4">
                        Approval Prediction
                      </h4>
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Status</p>
                          <p className={`text-lg font-semibold ${
                            modelPerformance.models.approval_prediction.status === 'Excellent' ? 'text-green-600' :
                            modelPerformance.models.approval_prediction.status === 'Good' ? 'text-blue-600' :
                            'text-gray-600'
                          }`}>
                            {modelPerformance.models.approval_prediction.status}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Accuracy</p>
                          <p className="text-lg font-semibold text-gray-900 dark:text-white">
                            {modelPerformance.models.approval_prediction.accuracy}%
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Total Predictions</p>
                          <p className="text-lg font-semibold text-gray-900 dark:text-white">
                            {modelPerformance.models.approval_prediction.total_predictions}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Recommendation Model */}
                    <div className="p-6 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-4">
                        Recommendation System
                      </h4>
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Status</p>
                          <p className={`text-lg font-semibold ${
                            modelPerformance.models.recommendation_system.status === 'Excellent' ? 'text-green-600' :
                            modelPerformance.models.recommendation_system.status === 'Good' ? 'text-blue-600' :
                            'text-gray-600'
                          }`}>
                            {modelPerformance.models.recommendation_system.status}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Success Rate</p>
                          <p className="text-lg font-semibold text-gray-900 dark:text-white">
                            {modelPerformance.models.recommendation_system.success_rate}%
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Total Recommendations</p>
                          <p className="text-lg font-semibold text-gray-900 dark:text-white">
                            {modelPerformance.models.recommendation_system.total_recommendations}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* System Recommendations */}
                  {modelPerformance.recommendations && modelPerformance.recommendations.length > 0 && (
                    <div className="p-6 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                        System Recommendations
                      </h3>
                      <ul className="space-y-2">
                        {modelPerformance.recommendations.map((rec, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-gray-700 dark:text-gray-300">
                            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Loader2 className="w-12 h-12 animate-spin text-purple-600 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">Loading model performance...</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default MLAnalysis;
