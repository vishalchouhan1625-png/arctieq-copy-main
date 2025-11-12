"""
Machine Learning API Routes for Arciteq Platform

This module provides REST API endpoints for ML-based predictions and analytics.

Endpoints:
- POST /api/ml/predict-efs - Predict EFS score for a project
- POST /api/ml/detect-anomalies - Detect anomalies in project scores
- POST /api/ml/detect-bias - Detect bias patterns in allocations
- GET /api/ml/stats - Get ML service statistics

Author: Arciteq Team
Version: 1.0.0
Session: 14
"""

from flask import Blueprint, jsonify, request
from app.services.ml_service import ml_service

# Create blueprint
ml_bp = Blueprint('ml', __name__, url_prefix='/api/ml')


@ml_bp.route('/predict-efs', methods=['POST'])
def predict_efs():
    """
    Predict EFS score for a project using ML (Feature: ML-001)

    Request Body:
    {
        "project": {
            "units": 100,
            "lihtc_amount": 5000000,
            "median_income_ratio": 0.8,
            "community_support": 0.75,
            "developer_capacity": 0.85
        },
        "historical_projects": [...]  # Optional
    }

    Returns:
        JSON with predicted score, confidence, and recommendations
    """
    try:
        data = request.get_json()

        if not data or 'project' not in data:
            return jsonify({
                'error': 'Missing project data',
                'message': 'Request must include "project" object'
            }), 400

        project = data['project']
        historical_projects = data.get('historical_projects', [])

        # Call ML service
        prediction = ml_service.predict_efs_score(project, historical_projects)

        return jsonify({
            'success': True,
            'prediction': prediction,
            'timestamp': request.headers.get('X-Request-Time', ''),
            'feature': 'ML-001'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to predict EFS score'
        }), 500


@ml_bp.route('/detect-anomalies', methods=['POST'])
def detect_anomalies():
    """
    Detect anomalies in project scores using statistical methods (Feature: ML-003)

    Request Body:
    {
        "projects": [...],
        "score_key": "efs_score"  # Optional, defaults to "efs_score"
    }

    Returns:
        JSON with detected anomalies, statistics, and recommendations
    """
    try:
        data = request.get_json()

        if not data or 'projects' not in data:
            return jsonify({
                'error': 'Missing projects data',
                'message': 'Request must include "projects" array'
            }), 400

        projects = data['projects']
        score_key = data.get('score_key', 'efs_score')

        if not isinstance(projects, list):
            return jsonify({
                'error': 'Invalid data type',
                'message': '"projects" must be an array'
            }), 400

        # Call ML service
        result = ml_service.detect_anomalies(projects, score_key)

        return jsonify({
            'success': True,
            'result': result,
            'timestamp': request.headers.get('X-Request-Time', ''),
            'feature': 'ML-003'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to detect anomalies'
        }), 500


@ml_bp.route('/detect-bias', methods=['POST'])
def detect_bias():
    """
    Detect bias patterns in project allocations (Feature: ML-004)

    Request Body:
    {
        "projects": [...],
        "demographic_key": "target_demographic"  # Optional
    }

    Returns:
        JSON with detected bias patterns and recommendations
    """
    try:
        data = request.get_json()

        if not data or 'projects' not in data:
            return jsonify({
                'error': 'Missing projects data',
                'message': 'Request must include "projects" array'
            }), 400

        projects = data['projects']
        demographic_key = data.get('demographic_key', 'target_demographic')

        if not isinstance(projects, list):
            return jsonify({
                'error': 'Invalid data type',
                'message': '"projects" must be an array'
            }), 400

        # Call ML service
        result = ml_service.detect_bias_patterns(projects, demographic_key)

        return jsonify({
            'success': True,
            'result': result,
            'timestamp': request.headers.get('X-Request-Time', ''),
            'feature': 'ML-004'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to detect bias patterns'
        }), 500


@ml_bp.route('/stats', methods=['GET'])
def get_ml_stats():
    """
    Get ML service statistics and capabilities

    Returns:
        JSON with ML service info and available features
    """
    return jsonify({
        'success': True,
        'ml_service': {
            'status': 'operational',
            'version': '2.0.0',
            'method': 'statistical_learning',
            'capabilities': [
                {
                    'feature_id': 'ML-001',
                    'name': 'EFS Score Prediction',
                    'status': 'available',
                    'endpoint': '/api/ml/predict-efs',
                    'method': 'k-nearest-neighbors',
                    'min_samples': ml_service.min_samples_for_prediction
                },
                {
                    'feature_id': 'ML-002',
                    'name': 'NLP for Applications',
                    'status': 'available',
                    'endpoint': '/api/ml/analyze-text',
                    'method': 'statistical_text_analysis',
                    'features': ['readability', 'sentiment', 'key_terms', 'entities', 'quality']
                },
                {
                    'feature_id': 'ML-003',
                    'name': 'Anomaly Detection',
                    'status': 'available',
                    'endpoint': '/api/ml/detect-anomalies',
                    'method': 'statistical_outlier_detection',
                    'techniques': ['z-score', 'iqr']
                },
                {
                    'feature_id': 'ML-004',
                    'name': 'Automated Bias Recognition',
                    'status': 'available',
                    'endpoint': '/api/ml/detect-bias',
                    'method': 'disparate_impact_analysis',
                    'threshold': '80% rule'
                },
                {
                    'feature_id': 'ML-005',
                    'name': 'Recommendation Optimization',
                    'status': 'available',
                    'endpoint': '/api/ml/optimize-recommendations',
                    'method': 'hybrid_collaborative_content',
                    'techniques': ['collaborative_filtering', 'content_based', 'context_aware']
                },
                {
                    'feature_id': 'ML-006',
                    'name': 'Predictive Analytics',
                    'status': 'available',
                    'endpoint': '/api/ml/predict-approval',
                    'method': 'similarity_based_classification',
                    'min_samples': 10
                },
                {
                    'feature_id': 'ML-007',
                    'name': 'Continuous Learning',
                    'status': 'available',
                    'endpoints': ['/api/ml/feedback', '/api/ml/performance'],
                    'method': 'feedback_based_improvement',
                    'metrics': ['mae', 'accuracy', 'success_rate']
                },
                {
                    'feature_id': 'ML-008',
                    'name': 'Explainable AI (XAI)',
                    'status': 'available',
                    'endpoint': '/api/ml/explain',
                    'method': 'statistical_interpretation',
                    'transparency_level': 'high'
                }
            ],
            'configuration': {
                'min_samples_for_prediction': ml_service.min_samples_for_prediction,
                'confidence_threshold': ml_service.confidence_threshold
            }
        },
        'timestamp': request.headers.get('X-Request-Time', '')
    })


@ml_bp.route('/optimize-recommendations', methods=['POST'])
def optimize_recommendations():
    """
    Optimize recommendations using ML collaborative filtering (Feature: ML-005)

    Request Body:
    {
        "project": {...},
        "historical_projects": [...],
        "context": {  # Optional
            "budget_constrained": true,
            "timeline_priority": "high"
        }
    }

    Returns:
        JSON with optimized recommendations, priorities, and confidence scores
    """
    try:
        data = request.get_json()

        if not data or 'project' not in data:
            return jsonify({
                'error': 'Missing project data',
                'message': 'Request must include "project" object'
            }), 400

        project = data['project']
        historical_projects = data.get('historical_projects', [])
        context = data.get('context', {})

        if not isinstance(historical_projects, list):
            return jsonify({
                'error': 'Invalid data type',
                'message': '"historical_projects" must be an array'
            }), 400

        # Call ML service
        result = ml_service.optimize_recommendations(project, historical_projects, context)

        return jsonify({
            'success': True,
            'result': result,
            'timestamp': request.headers.get('X-Request-Time', ''),
            'feature': 'ML-005'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to optimize recommendations'
        }), 500


@ml_bp.route('/predict-approval', methods=['POST'])
def predict_approval():
    """
    Predict approval likelihood for a project (Feature: ML-006)

    Request Body:
    {
        "project": {
            "efs_score": 75,
            "units": 100,
            "lihtc_amount": 5000000,
            "developer_capacity": 0.85,
            "community_support": 0.80
        },
        "historical_projects": [...]  # Required
    }

    Returns:
        JSON with approval probability, risk factors, and success indicators
    """
    try:
        data = request.get_json()

        if not data or 'project' not in data:
            return jsonify({
                'error': 'Missing project data',
                'message': 'Request must include "project" object'
            }), 400

        project = data['project']
        historical_projects = data.get('historical_projects', [])

        if not isinstance(historical_projects, list):
            return jsonify({
                'error': 'Invalid data type',
                'message': '"historical_projects" must be an array'
            }), 400

        # Call ML service
        prediction = ml_service.predict_approval_likelihood(project, historical_projects)

        return jsonify({
            'success': True,
            'prediction': prediction,
            'timestamp': request.headers.get('X-Request-Time', ''),
            'feature': 'ML-006'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to predict approval likelihood'
        }), 500


@ml_bp.route('/analyze-text', methods=['POST'])
def analyze_text():
    """
    Analyze application text using NLP (Feature: ML-002)

    Request Body:
    {
        "text": "Your project description or application text...",
        "type": "project_description"  # Optional
    }

    Returns:
        JSON with text statistics, readability, sentiment, quality, and recommendations
    """
    try:
        data = request.get_json()

        if not data or 'text' not in data:
            return jsonify({
                'error': 'Missing text',
                'message': 'Request must include "text" field'
            }), 400

        text = data['text']
        text_type = data.get('type', 'project_description')

        # Call ML service
        analysis = ml_service.analyze_application_text(text, text_type)

        if 'error' in analysis:
            return jsonify({
                'success': False,
                'error': analysis['error'],
                'message': 'Text analysis failed'
            }), 400

        return jsonify({
            'success': True,
            'analysis': analysis,
            'timestamp': request.headers.get('X-Request-Time', ''),
            'feature': 'ML-002'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to analyze text'
        }), 500


@ml_bp.route('/explain', methods=['POST'])
def explain_prediction():
    """
    Explain ML prediction for transparency (Feature: ML-008)

    Request Body:
    {
        "prediction_type": "efs",  # or "anomaly", "bias", "recommendation", "approval"
        "prediction_result": {...},  # The prediction result to explain
        "project": {...}  # Optional project data for context
    }

    Returns:
        JSON with detailed explanation, key factors, decision path, and limitations
    """
    try:
        data = request.get_json()

        if not data or 'prediction_type' not in data or 'prediction_result' not in data:
            return jsonify({
                'error': 'Missing required fields',
                'message': 'Request must include "prediction_type" and "prediction_result"'
            }), 400

        prediction_type = data['prediction_type']
        prediction_result = data['prediction_result']
        project = data.get('project')

        # Call ML service
        explanation = ml_service.explain_prediction(prediction_type, prediction_result, project)

        return jsonify({
            'success': True,
            'explanation': explanation,
            'timestamp': request.headers.get('X-Request-Time', ''),
            'feature': 'ML-008'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to explain prediction'
        }), 500


@ml_bp.route('/feedback', methods=['POST'])
def submit_feedback():
    """
    Submit feedback for continuous learning (Feature: ML-007)

    Request Body:
    {
        "prediction_id": "unique-id",
        "prediction_type": "efs",  # or "approval", "recommendation"
        "actual_outcome": 75,  # Actual EFS score, approval boolean, or recommendation result
        "feedback_data": {
            "predicted_outcome": 70,
            "project_data": {...},
            "context": {...}
        }
    }

    Returns:
        JSON with update status and model performance metrics
    """
    try:
        data = request.get_json()

        required_fields = ['prediction_id', 'prediction_type', 'actual_outcome', 'feedback_data']
        if not data or not all(field in data for field in required_fields):
            return jsonify({
                'error': 'Missing required fields',
                'message': f'Request must include: {", ".join(required_fields)}'
            }), 400

        prediction_id = data['prediction_id']
        prediction_type = data['prediction_type']
        actual_outcome = data['actual_outcome']
        feedback_data = data['feedback_data']

        # Call ML service
        result = ml_service.update_with_feedback(
            prediction_id, prediction_type, actual_outcome, feedback_data
        )

        return jsonify({
            'success': result.get('success', True),
            'result': result,
            'timestamp': request.headers.get('X-Request-Time', ''),
            'feature': 'ML-007'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to process feedback'
        }), 500


@ml_bp.route('/performance', methods=['GET'])
def get_performance():
    """
    Get ML model performance metrics (Feature: ML-007)

    Returns:
        JSON with performance metrics for all ML models
    """
    try:
        # Call ML service
        performance = ml_service.get_model_performance()

        return jsonify({
            'success': True,
            'performance': performance,
            'timestamp': request.headers.get('X-Request-Time', ''),
            'feature': 'ML-007'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to retrieve performance metrics'
        }), 500


@ml_bp.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint for ML service"""
    return jsonify({
        'status': 'healthy',
        'service': 'ml',
        'features_available': 8
    })
