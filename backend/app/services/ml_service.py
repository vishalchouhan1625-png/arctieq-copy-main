"""
Machine Learning Service for Arciteq Platform

This module provides ML-based predictions and analytics including:
- ML-001: EFS score prediction based on historical patterns
- ML-003: Anomaly detection in project scores
- ML-004: Automated bias pattern recognition
- ML-006: Predictive analytics for project success

Author: Arciteq Team
Version: 1.0.0
Session: 14
"""

import numpy as np
from typing import Dict, List, Tuple, Any
from datetime import datetime
import statistics
import re


class MLService:
    """
    Machine Learning service using statistical learning and pattern recognition.

    This service provides intelligent predictions based on historical data patterns,
    serving as a foundation for future deep learning model integration.
    """

    def __init__(self):
        """Initialize ML service with configuration."""
        self.min_samples_for_prediction = 5
        self.confidence_threshold = 0.7
        self.feedback_data = []  # Store feedback for continuous learning
        self.model_performance_metrics = {
            'efs_predictions': {'total': 0, 'correct': 0, 'mae': 0.0},
            'approval_predictions': {'total': 0, 'correct': 0, 'accuracy': 0.0},
            'recommendations_followed': {'total': 0, 'successful': 0, 'rate': 0.0}
        }

    def predict_efs_score(self, project_features: Dict[str, Any],
                         historical_projects: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Predict EFS score using statistical learning from historical data.

        ML-001: ML-based EFS score prediction

        Args:
            project_features: Dictionary containing project attributes
            historical_projects: List of historical projects with known EFS scores

        Returns:
            Dictionary with predicted EFS score, confidence, and reasoning
        """
        if len(historical_projects) < self.min_samples_for_prediction:
            return {
                'predicted_score': None,
                'confidence': 0.0,
                'method': 'insufficient_data',
                'reasoning': f'Need at least {self.min_samples_for_prediction} historical projects for prediction',
                'recommendations': ['Collect more historical data', 'Use rule-based EFS calculation']
            }

        # Extract features for similarity calculation
        feature_keys = ['units', 'lihtc_amount', 'median_income_ratio',
                       'community_support', 'developer_capacity']

        # Find similar projects using weighted similarity
        similarities = []
        for hist_project in historical_projects:
            similarity_score = self._calculate_similarity(
                project_features, hist_project, feature_keys
            )
            similarities.append({
                'project': hist_project,
                'similarity': similarity_score,
                'efs_score': hist_project.get('efs_score', 0)
            })

        # Sort by similarity and take top K neighbors
        similarities.sort(key=lambda x: x['similarity'], reverse=True)
        k = min(5, len(similarities))
        top_neighbors = similarities[:k]

        # Weighted average based on similarity
        total_weight = sum(n['similarity'] for n in top_neighbors)
        if total_weight == 0:
            return {
                'predicted_score': None,
                'confidence': 0.0,
                'method': 'no_similar_projects',
                'reasoning': 'No similar historical projects found'
            }

        weighted_score = sum(
            n['efs_score'] * n['similarity']
            for n in top_neighbors
        ) / total_weight

        # Calculate confidence based on similarity and variance
        avg_similarity = total_weight / k
        score_variance = np.var([n['efs_score'] for n in top_neighbors])
        confidence = avg_similarity * (1 - min(score_variance / 100, 0.5))

        # Generate reasoning
        reasoning_parts = [
            f"Analyzed {len(historical_projects)} historical projects",
            f"Found {k} similar projects with average similarity of {avg_similarity:.2f}",
            f"Score variance: {score_variance:.2f}"
        ]

        return {
            'predicted_score': round(weighted_score, 2),
            'confidence': round(confidence, 3),
            'method': 'k-nearest-neighbors',
            'k_neighbors': k,
            'similar_projects': [
                {
                    'id': n['project'].get('id'),
                    'name': n['project'].get('project_name'),
                    'similarity': round(n['similarity'], 3),
                    'efs_score': n['efs_score']
                }
                for n in top_neighbors
            ],
            'reasoning': ' | '.join(reasoning_parts),
            'recommendations': self._generate_ml_recommendations(
                weighted_score, confidence, score_variance
            )
        }

    def detect_anomalies(self, projects: List[Dict[str, Any]],
                        score_key: str = 'efs_score') -> Dict[str, Any]:
        """
        Detect anomalies in project scores using statistical methods.

        ML-003: Anomaly detection

        Args:
            projects: List of projects to analyze
            score_key: Key to use for score values

        Returns:
            Dictionary with anomalies, patterns, and insights
        """
        if len(projects) < 3:
            return {
                'anomalies': [],
                'method': 'insufficient_data',
                'summary': 'Need at least 3 projects for anomaly detection'
            }

        # Extract scores
        scores = [p.get(score_key, 0) for p in projects if score_key in p]

        if len(scores) < 3:
            return {
                'anomalies': [],
                'method': 'insufficient_scores',
                'summary': 'Not enough projects with scores'
            }

        # Calculate statistical thresholds
        mean_score = statistics.mean(scores)
        std_dev = statistics.stdev(scores) if len(scores) > 1 else 0
        median_score = statistics.median(scores)

        # IQR method for outlier detection
        sorted_scores = sorted(scores)
        q1_idx = len(sorted_scores) // 4
        q3_idx = 3 * len(sorted_scores) // 4
        q1 = sorted_scores[q1_idx]
        q3 = sorted_scores[q3_idx]
        iqr = q3 - q1

        lower_bound = q1 - 1.5 * iqr
        upper_bound = q3 + 1.5 * iqr

        # Z-score method
        z_threshold = 2.5

        # Detect anomalies
        anomalies = []
        for project in projects:
            score = project.get(score_key)
            if score is None:
                continue

            # Calculate z-score
            z_score = (score - mean_score) / std_dev if std_dev > 0 else 0

            # Check if anomalous
            is_iqr_outlier = score < lower_bound or score > upper_bound
            is_z_outlier = abs(z_score) > z_threshold

            if is_iqr_outlier or is_z_outlier:
                anomaly_type = []
                if score > upper_bound or z_score > z_threshold:
                    anomaly_type.append('exceptionally_high')
                if score < lower_bound or z_score < -z_threshold:
                    anomaly_type.append('exceptionally_low')

                anomalies.append({
                    'project_id': project.get('id'),
                    'project_name': project.get('project_name'),
                    'score': score,
                    'z_score': round(z_score, 2),
                    'deviation_from_mean': round(score - mean_score, 2),
                    'deviation_from_median': round(score - median_score, 2),
                    'anomaly_type': anomaly_type,
                    'severity': 'high' if abs(z_score) > 3 else 'medium',
                    'explanation': self._explain_anomaly(
                        score, mean_score, median_score, z_score
                    )
                })

        # Identify patterns
        patterns = self._identify_patterns(projects, scores, anomalies)

        return {
            'anomalies': anomalies,
            'anomaly_count': len(anomalies),
            'total_projects': len(projects),
            'anomaly_rate': round(len(anomalies) / len(projects) * 100, 1),
            'method': 'statistical_outlier_detection',
            'statistics': {
                'mean': round(mean_score, 2),
                'median': round(median_score, 2),
                'std_dev': round(std_dev, 2),
                'q1': round(q1, 2),
                'q3': round(q3, 2),
                'iqr': round(iqr, 2),
                'lower_bound': round(lower_bound, 2),
                'upper_bound': round(upper_bound, 2)
            },
            'patterns': patterns,
            'recommendations': self._generate_anomaly_recommendations(anomalies, patterns)
        }

    def detect_bias_patterns(self, projects: List[Dict[str, Any]],
                            demographic_key: str = 'target_demographic') -> Dict[str, Any]:
        """
        Detect automated bias patterns in project allocations.

        ML-004: Automated bias recognition

        Args:
            projects: List of projects to analyze
            demographic_key: Key for demographic information

        Returns:
            Dictionary with detected bias patterns and recommendations
        """
        if len(projects) < 10:
            return {
                'bias_detected': False,
                'method': 'insufficient_data',
                'message': 'Need at least 10 projects for bias pattern detection'
            }

        # Group projects by demographic characteristics
        demographic_groups = {}
        for project in projects:
            demographic = project.get(demographic_key, 'Unknown')
            if demographic not in demographic_groups:
                demographic_groups[demographic] = []
            demographic_groups[demographic].append(project)

        # Calculate average scores by demographic
        demographic_stats = {}
        all_scores = []

        for demographic, group_projects in demographic_groups.items():
            scores = [p.get('efs_score', 0) for p in group_projects if 'efs_score' in p]
            if scores:
                demographic_stats[demographic] = {
                    'count': len(scores),
                    'avg_score': statistics.mean(scores),
                    'median_score': statistics.median(scores),
                    'min_score': min(scores),
                    'max_score': max(scores),
                    'std_dev': statistics.stdev(scores) if len(scores) > 1 else 0
                }
                all_scores.extend(scores)

        if not all_scores:
            return {
                'bias_detected': False,
                'method': 'no_scores',
                'message': 'No scored projects available for analysis'
            }

        # Calculate overall statistics
        overall_mean = statistics.mean(all_scores)
        overall_std = statistics.stdev(all_scores) if len(all_scores) > 1 else 0

        # Detect disparate impact (80% rule)
        bias_patterns = []

        if len(demographic_stats) >= 2:
            sorted_demographics = sorted(
                demographic_stats.items(),
                key=lambda x: x[1]['avg_score']
            )

            lowest_group = sorted_demographics[0]
            highest_group = sorted_demographics[-1]

            # Disparate impact ratio
            if highest_group[1]['avg_score'] > 0:
                impact_ratio = lowest_group[1]['avg_score'] / highest_group[1]['avg_score']

                if impact_ratio < 0.8:
                    bias_patterns.append({
                        'type': 'disparate_impact',
                        'severity': 'high' if impact_ratio < 0.6 else 'medium',
                        'affected_group': lowest_group[0],
                        'comparison_group': highest_group[0],
                        'impact_ratio': round(impact_ratio, 3),
                        'avg_score_difference': round(
                            highest_group[1]['avg_score'] - lowest_group[1]['avg_score'], 2
                        ),
                        'explanation': f"The {lowest_group[0]} group has an average score "
                                     f"{round(impact_ratio * 100, 1)}% of the {highest_group[0]} group, "
                                     f"below the 80% threshold indicating potential bias."
                    })

        # Check for statistical significance in score differences
        for demographic, stats in demographic_stats.items():
            deviation = stats['avg_score'] - overall_mean
            z_score = deviation / overall_std if overall_std > 0 else 0

            if abs(z_score) > 2:
                bias_patterns.append({
                    'type': 'statistical_anomaly',
                    'severity': 'high' if abs(z_score) > 3 else 'medium',
                    'affected_group': demographic,
                    'z_score': round(z_score, 2),
                    'avg_score': round(stats['avg_score'], 2),
                    'overall_avg': round(overall_mean, 2),
                    'deviation': round(deviation, 2),
                    'explanation': f"The {demographic} group shows {'significantly higher' if z_score > 0 else 'significantly lower'} "
                                 f"scores than average (z-score: {round(z_score, 2)})"
                })

        return {
            'bias_detected': len(bias_patterns) > 0,
            'bias_patterns': bias_patterns,
            'pattern_count': len(bias_patterns),
            'method': 'statistical_bias_detection',
            'demographic_stats': {
                k: {
                    'count': v['count'],
                    'avg_score': round(v['avg_score'], 2),
                    'median_score': round(v['median_score'], 2)
                }
                for k, v in demographic_stats.items()
            },
            'overall_statistics': {
                'mean': round(overall_mean, 2),
                'std_dev': round(overall_std, 2),
                'total_projects': len(projects)
            },
            'recommendations': self._generate_bias_recommendations(bias_patterns)
        }

    def _calculate_similarity(self, project1: Dict, project2: Dict,
                            feature_keys: List[str]) -> float:
        """Calculate similarity between two projects using weighted Euclidean distance."""
        weights = {
            'units': 0.15,
            'lihtc_amount': 0.25,
            'median_income_ratio': 0.20,
            'community_support': 0.20,
            'developer_capacity': 0.20
        }

        distances = []
        for key in feature_keys:
            val1 = project1.get(key, 0)
            val2 = project2.get(key, 0)

            # Normalize values (simple min-max normalization)
            if key == 'lihtc_amount':
                val1 = min(val1 / 10000000, 1)  # Normalize to $10M max
                val2 = min(val2 / 10000000, 1)
            elif key == 'units':
                val1 = min(val1 / 200, 1)  # Normalize to 200 units max
                val2 = min(val2 / 200, 1)
            else:
                val1 = min(max(val1, 0), 1)  # Clamp to [0, 1]
                val2 = min(max(val2, 0), 1)

            # Weighted squared difference
            weight = weights.get(key, 0.2)
            distances.append(weight * (val1 - val2) ** 2)

        # Convert distance to similarity (closer to 1 = more similar)
        euclidean_dist = sum(distances) ** 0.5
        similarity = 1 / (1 + euclidean_dist)

        return similarity

    def _generate_ml_recommendations(self, predicted_score: float,
                                    confidence: float, variance: float) -> List[str]:
        """Generate recommendations based on ML prediction."""
        recommendations = []

        if confidence < 0.5:
            recommendations.append("Low confidence - collect more similar historical data")

        if variance > 50:
            recommendations.append("High variance in similar projects - review for consistency")

        if predicted_score < 60:
            recommendations.append("Predicted low score - consider project improvements before submission")
        elif predicted_score > 80:
            recommendations.append("Predicted high score - strong project candidate")

        return recommendations

    def _explain_anomaly(self, score: float, mean: float,
                        median: float, z_score: float) -> str:
        """Generate human-readable explanation for anomaly."""
        if score > mean:
            return (f"Score is {round(score - mean, 1)} points above average "
                   f"(z-score: {round(z_score, 1)}), indicating exceptional performance")
        else:
            return (f"Score is {round(mean - score, 1)} points below average "
                   f"(z-score: {round(z_score, 1)}), requiring investigation")

    def _identify_patterns(self, projects: List[Dict], scores: List[float],
                          anomalies: List[Dict]) -> List[Dict]:
        """Identify patterns in anomalies."""
        patterns = []

        if len(anomalies) > len(projects) * 0.2:
            patterns.append({
                'type': 'high_anomaly_rate',
                'description': f"{len(anomalies)} out of {len(projects)} projects are anomalous",
                'suggestion': 'Review scoring methodology for consistency'
            })

        return patterns

    def _generate_anomaly_recommendations(self, anomalies: List[Dict],
                                         patterns: List[Dict]) -> List[str]:
        """Generate recommendations for handling anomalies."""
        recommendations = []

        if len(anomalies) > 0:
            recommendations.append("Review flagged projects for data quality issues")
            recommendations.append("Investigate causes of exceptional scores")

        for pattern in patterns:
            if pattern['type'] == 'high_anomaly_rate':
                recommendations.append("Consider recalibrating scoring algorithm")

        return recommendations

    def _generate_bias_recommendations(self, bias_patterns: List[Dict]) -> List[str]:
        """Generate recommendations for addressing bias."""
        recommendations = []

        for pattern in bias_patterns:
            if pattern['type'] == 'disparate_impact':
                recommendations.append(
                    f"Review scoring criteria - {pattern['affected_group']} group shows disparate impact"
                )
            elif pattern['type'] == 'statistical_anomaly':
                recommendations.append(
                    f"Investigate factors affecting {pattern['affected_group']} group scores"
                )

        if len(bias_patterns) > 0:
            recommendations.append("Consider bias mitigation strategies in scoring algorithm")
            recommendations.append("Conduct detailed equity analysis")

        return recommendations

    def optimize_recommendations(self, project: Dict[str, Any],
                                historical_projects: List[Dict[str, Any]],
                                context: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        Optimize recommendations using collaborative filtering and content-based approaches.

        ML-005: Recommendation system optimization

        Args:
            project: Project to generate recommendations for
            historical_projects: Historical project data for pattern learning
            context: Optional context (user preferences, constraints, etc.)

        Returns:
            Dictionary with optimized recommendations and confidence scores
        """
        if len(historical_projects) < 3:
            return {
                'recommendations': [],
                'method': 'insufficient_data',
                'message': 'Need at least 3 historical projects for recommendation optimization'
            }

        context = context or {}

        # Extract project characteristics
        project_score = project.get('efs_score', 0)
        project_features = {
            'units': project.get('units', 0),
            'lihtc_amount': project.get('lihtc_amount', 0),
            'location': project.get('location', 'unknown'),
            'target_demographic': project.get('target_demographic', 'unknown')
        }

        # Find similar successful projects
        successful_projects = [
            p for p in historical_projects
            if p.get('efs_score', 0) >= 75 and p.get('approved', False)
        ]

        if len(successful_projects) == 0:
            successful_projects = sorted(
                historical_projects,
                key=lambda x: x.get('efs_score', 0),
                reverse=True
            )[:5]

        # Generate recommendations based on gaps
        recommendations = []

        # Analyze score gaps
        if project_score < 60:
            # Critical improvements needed
            recommendations.append({
                'category': 'critical',
                'priority': 'high',
                'recommendation': 'Improve financial viability metrics',
                'impact': 'high',
                'confidence': 0.9,
                'reasoning': 'Projects below 60 EFS score have low approval rates',
                'suggested_actions': [
                    'Increase LIHTC amount to improve financial feasibility',
                    'Strengthen developer capacity documentation',
                    'Enhance community support evidence'
                ]
            })
        elif project_score < 75:
            # Moderate improvements
            recommendations.append({
                'category': 'improvement',
                'priority': 'medium',
                'recommendation': 'Strengthen key scoring dimensions',
                'impact': 'medium',
                'confidence': 0.75,
                'reasoning': 'Projects between 60-75 benefit from targeted improvements',
                'suggested_actions': [
                    'Improve geographic equity score',
                    'Enhance community engagement metrics',
                    'Strengthen financial projections'
                ]
            })

        # Content-based recommendations from similar successful projects
        avg_successful_score = statistics.mean([p.get('efs_score', 0) for p in successful_projects])
        score_gap = avg_successful_score - project_score

        if score_gap > 10:
            # Learn from successful projects
            avg_units = statistics.mean([p.get('units', 0) for p in successful_projects])
            avg_lihtc = statistics.mean([p.get('lihtc_amount', 0) for p in successful_projects])

            recommendations.append({
                'category': 'benchmarking',
                'priority': 'medium',
                'recommendation': 'Align with successful project patterns',
                'impact': 'medium',
                'confidence': 0.7,
                'reasoning': f'Successful projects average {round(avg_successful_score, 1)} EFS score',
                'suggested_actions': [
                    f'Consider scaling to ~{int(avg_units)} units (successful avg)',
                    f'Target LIHTC amount around ${int(avg_lihtc):,}',
                    'Study approval patterns of similar successful projects'
                ]
            })

        # Collaborative filtering: Find projects with similar characteristics
        similar_projects = []
        feature_keys = ['units', 'lihtc_amount']

        for hist_project in historical_projects:
            similarity = self._calculate_similarity(project, hist_project, feature_keys)
            if similarity > 0.7:
                similar_projects.append({
                    'project': hist_project,
                    'similarity': similarity
                })

        if similar_projects:
            # Analyze what worked for similar projects
            similar_approved = [
                sp for sp in similar_projects
                if sp['project'].get('approved', False)
            ]

            approval_rate = len(similar_approved) / len(similar_projects) if similar_projects else 0

            recommendations.append({
                'category': 'peer_analysis',
                'priority': 'low',
                'recommendation': 'Learn from similar projects',
                'impact': 'low',
                'confidence': 0.6,
                'reasoning': f'{len(similar_projects)} similar projects found, {round(approval_rate * 100, 1)}% approval rate',
                'suggested_actions': [
                    f'Review strategies from {len(similar_approved)} approved similar projects',
                    'Identify unique differentiators from rejected similar projects',
                    'Consider market timing and conditions'
                ]
            })

        # Context-based recommendations
        if context.get('budget_constrained', False):
            recommendations.append({
                'category': 'optimization',
                'priority': 'high',
                'recommendation': 'Optimize cost-effectiveness',
                'impact': 'high',
                'confidence': 0.8,
                'reasoning': 'Budget constraints require efficiency focus',
                'suggested_actions': [
                    'Maximize units per dollar of LIHTC',
                    'Consider cost-effective construction methods',
                    'Explore partnership opportunities to share costs'
                ]
            })

        # Sort by priority and confidence
        priority_order = {'high': 3, 'medium': 2, 'low': 1}
        recommendations.sort(
            key=lambda x: (priority_order.get(x['priority'], 0), x['confidence']),
            reverse=True
        )

        return {
            'recommendations': recommendations,
            'total_recommendations': len(recommendations),
            'method': 'hybrid_collaborative_content',
            'analysis': {
                'project_score': project_score,
                'successful_projects_analyzed': len(successful_projects),
                'similar_projects_found': len(similar_projects),
                'avg_successful_score': round(avg_successful_score, 2) if successful_projects else None,
                'score_gap': round(score_gap, 2) if successful_projects else None
            },
            'confidence_distribution': {
                'high': len([r for r in recommendations if r['confidence'] >= 0.8]),
                'medium': len([r for r in recommendations if 0.6 <= r['confidence'] < 0.8]),
                'low': len([r for r in recommendations if r['confidence'] < 0.6])
            }
        }

    def predict_approval_likelihood(self, project: Dict[str, Any],
                                   historical_projects: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Predict approval likelihood using historical patterns and risk factors.

        ML-006: Predictive analytics for project success

        Args:
            project: Project to predict approval for
            historical_projects: Historical projects with approval outcomes

        Returns:
            Dictionary with approval probability, risk factors, and success indicators
        """
        if len(historical_projects) < 10:
            return {
                'approval_probability': None,
                'confidence': 0.0,
                'method': 'insufficient_data',
                'message': 'Need at least 10 historical projects for approval prediction'
            }

        # Extract features for prediction
        feature_keys = ['units', 'lihtc_amount', 'median_income_ratio',
                       'community_support', 'developer_capacity']

        # Separate approved and rejected projects
        approved_projects = [p for p in historical_projects if p.get('approved', False)]
        rejected_projects = [p for p in historical_projects if not p.get('approved', True)]

        if len(approved_projects) == 0 or len(rejected_projects) == 0:
            # Fallback to score-based estimation
            efs_score = project.get('efs_score', 0)
            probability = min(max(efs_score / 100, 0), 1)

            return {
                'approval_probability': round(probability, 3),
                'confidence': 0.5,
                'method': 'score_based_estimation',
                'reasoning': 'Insufficient approved/rejected project balance for ML prediction'
            }

        # Calculate similarity to both approved and rejected groups
        approved_similarities = []
        rejected_similarities = []

        for approved in approved_projects:
            sim = self._calculate_similarity(project, approved, feature_keys)
            approved_similarities.append(sim)

        for rejected in rejected_projects:
            sim = self._calculate_similarity(project, rejected, feature_keys)
            rejected_similarities.append(sim)

        # Average similarity to each group
        avg_approved_sim = statistics.mean(approved_similarities)
        avg_rejected_sim = statistics.mean(rejected_similarities)

        # Calculate probability based on similarity ratio
        total_sim = avg_approved_sim + avg_rejected_sim
        if total_sim > 0:
            probability = avg_approved_sim / total_sim
        else:
            probability = 0.5

        # Adjust based on EFS score
        efs_score = project.get('efs_score', 50)
        efs_factor = efs_score / 100

        # Weighted combination (70% similarity, 30% EFS score)
        final_probability = 0.7 * probability + 0.3 * efs_factor

        # Identify risk factors
        risk_factors = []
        success_indicators = []

        # Analyze individual features
        if efs_score < 60:
            risk_factors.append({
                'factor': 'low_efs_score',
                'severity': 'high',
                'description': f'EFS score of {efs_score} is below typical approval threshold (60)',
                'impact': -0.2
            })
        elif efs_score > 75:
            success_indicators.append({
                'factor': 'strong_efs_score',
                'strength': 'high',
                'description': f'EFS score of {efs_score} exceeds typical approval threshold',
                'impact': 0.2
            })

        # Check LIHTC amount
        approved_lihtc = [p.get('lihtc_amount', 0) for p in approved_projects]
        avg_approved_lihtc = statistics.mean(approved_lihtc)
        project_lihtc = project.get('lihtc_amount', 0)

        if project_lihtc < avg_approved_lihtc * 0.7:
            risk_factors.append({
                'factor': 'low_lihtc_amount',
                'severity': 'medium',
                'description': f'LIHTC amount ${project_lihtc:,} is below approved average ${int(avg_approved_lihtc):,}',
                'impact': -0.1
            })
        elif project_lihtc > avg_approved_lihtc * 1.2:
            success_indicators.append({
                'factor': 'strong_lihtc_amount',
                'strength': 'medium',
                'description': f'LIHTC amount exceeds approved project average',
                'impact': 0.1
            })

        # Check developer capacity
        developer_capacity = project.get('developer_capacity', 0)
        if developer_capacity < 0.6:
            risk_factors.append({
                'factor': 'weak_developer_capacity',
                'severity': 'high',
                'description': 'Developer capacity score is below recommended threshold',
                'impact': -0.15
            })
        elif developer_capacity > 0.8:
            success_indicators.append({
                'factor': 'strong_developer_capacity',
                'strength': 'high',
                'description': 'Developer demonstrates strong capacity',
                'impact': 0.15
            })

        # Check community support
        community_support = project.get('community_support', 0)
        if community_support < 0.5:
            risk_factors.append({
                'factor': 'low_community_support',
                'severity': 'medium',
                'description': 'Community support below recommended level',
                'impact': -0.1
            })
        elif community_support > 0.75:
            success_indicators.append({
                'factor': 'strong_community_support',
                'strength': 'medium',
                'description': 'Strong community backing',
                'impact': 0.1
            })

        # Calculate adjusted probability with risk factors
        risk_adjustment = sum(rf['impact'] for rf in risk_factors)
        success_adjustment = sum(si['impact'] for si in success_indicators)
        adjusted_probability = final_probability + risk_adjustment + success_adjustment
        adjusted_probability = min(max(adjusted_probability, 0), 1)

        # Calculate confidence based on data quality
        confidence = min(
            len(historical_projects) / 50,  # More data = higher confidence
            avg_approved_sim * 1.2  # Higher similarity = higher confidence
        )
        confidence = min(confidence, 0.95)

        # Generate outcome prediction
        if adjusted_probability >= 0.75:
            outcome = 'highly_likely'
            recommendation = 'Strong approval candidate - proceed with confidence'
        elif adjusted_probability >= 0.6:
            outcome = 'likely'
            recommendation = 'Good approval prospects - address minor risk factors'
        elif adjusted_probability >= 0.4:
            outcome = 'uncertain'
            recommendation = 'Moderate risk - strengthen weak areas before submission'
        else:
            outcome = 'unlikely'
            recommendation = 'High risk - substantial improvements needed'

        return {
            'approval_probability': round(adjusted_probability, 3),
            'confidence': round(confidence, 3),
            'outcome_prediction': outcome,
            'method': 'similarity_based_classification',
            'recommendation': recommendation,
            'risk_factors': risk_factors,
            'success_indicators': success_indicators,
            'analysis': {
                'historical_projects_analyzed': len(historical_projects),
                'approved_projects': len(approved_projects),
                'rejected_projects': len(rejected_projects),
                'similarity_to_approved': round(avg_approved_sim, 3),
                'similarity_to_rejected': round(avg_rejected_sim, 3),
                'efs_score': efs_score,
                'base_probability': round(probability, 3),
                'efs_adjusted_probability': round(final_probability, 3),
                'risk_adjustment': round(risk_adjustment, 3),
                'success_adjustment': round(success_adjustment, 3)
            },
            'key_factors': {
                'most_critical_risk': risk_factors[0] if risk_factors else None,
                'strongest_indicator': success_indicators[0] if success_indicators else None,
                'total_risk_factors': len(risk_factors),
                'total_success_indicators': len(success_indicators)
            }
        }

    def explain_prediction(self, prediction_type: str, prediction_result: Dict[str, Any],
                          project: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        Generate human-readable explanations for ML predictions.

        ML-008: Explainable AI (XAI) for algorithm transparency

        Args:
            prediction_type: Type of prediction ('efs', 'anomaly', 'bias', 'recommendation', 'approval')
            prediction_result: The prediction result to explain
            project: Optional project data for context

        Returns:
            Dictionary with detailed explanation, key factors, and transparency info
        """
        explanation = {
            'prediction_type': prediction_type,
            'explanation_method': 'statistical_interpretation',
            'transparency_level': 'high',
            'summary': '',
            'key_factors': [],
            'decision_path': [],
            'confidence_explanation': '',
            'limitations': [],
            'recommendations_for_improvement': []
        }

        if prediction_type == 'efs':
            explanation.update(self._explain_efs_prediction(prediction_result, project))
        elif prediction_type == 'anomaly':
            explanation.update(self._explain_anomaly_detection(prediction_result))
        elif prediction_type == 'bias':
            explanation.update(self._explain_bias_detection(prediction_result))
        elif prediction_type == 'recommendation':
            explanation.update(self._explain_recommendations(prediction_result))
        elif prediction_type == 'approval':
            explanation.update(self._explain_approval_prediction(prediction_result, project))
        else:
            explanation['summary'] = 'Unknown prediction type'
            explanation['limitations'].append('Cannot explain unknown prediction types')

        return explanation

    def _explain_efs_prediction(self, prediction: Dict[str, Any], project: Dict[str, Any]) -> Dict[str, Any]:
        """Explain EFS score prediction."""
        predicted_score = prediction.get('predicted_score')
        confidence = prediction.get('confidence', 0)
        k_neighbors = prediction.get('k_neighbors', 0)
        similar_projects = prediction.get('similar_projects', [])

        summary = (
            f"The predicted EFS score of {predicted_score} was calculated using K-Nearest Neighbors algorithm, "
            f"which found {k_neighbors} similar historical projects with an average similarity of "
            f"{confidence:.1%}. The prediction is based on weighted averaging of these similar projects' scores."
        )

        key_factors = [
            {
                'factor': 'Similar Projects',
                'importance': 'high',
                'description': f'Found {k_neighbors} projects with similar characteristics',
                'impact': f'Average score of similar projects heavily influences prediction'
            },
            {
                'factor': 'Similarity Scores',
                'importance': 'high',
                'description': f'Projects matched with {confidence:.1%} average similarity',
                'impact': 'Higher similarity = more reliable prediction'
            }
        ]

        if similar_projects:
            top_similar = similar_projects[0]
            key_factors.append({
                'factor': 'Most Similar Project',
                'importance': 'medium',
                'description': f"{top_similar.get('name', 'Unknown')} (similarity: {top_similar.get('similarity', 0):.1%})",
                'impact': f"EFS score: {top_similar.get('efs_score', 0)}"
            })

        decision_path = [
            '1. Extract project features (units, LIHTC amount, ratios, etc.)',
            f'2. Calculate similarity to {len(similar_projects)} historical projects',
            f'3. Select top {k_neighbors} most similar projects (K-NN)',
            '4. Weight each project by similarity score',
            f'5. Calculate weighted average: {predicted_score}'
        ]

        confidence_explanation = (
            f"Confidence of {confidence:.1%} is based on: (1) Average similarity to matched projects, "
            f"and (2) Low variance among similar projects' scores. Higher confidence means more reliable prediction."
        )

        limitations = [
            f'Requires at least {self.min_samples_for_prediction} historical projects for prediction',
            'Accuracy depends on quality and relevance of historical data',
            'May not account for unique market conditions or recent policy changes',
            'Prediction is only as good as the similarity calculation'
        ]

        return {
            'summary': summary,
            'key_factors': key_factors,
            'decision_path': decision_path,
            'confidence_explanation': confidence_explanation,
            'limitations': limitations
        }

    def _explain_anomaly_detection(self, result: Dict[str, Any]) -> Dict[str, Any]:
        """Explain anomaly detection results."""
        anomaly_count = result.get('anomaly_count', 0)
        total_projects = result.get('total_projects', 0)
        method = result.get('method', 'unknown')
        stats = result.get('statistics', {})

        summary = (
            f"Detected {anomaly_count} anomalous projects out of {total_projects} total "
            f"({result.get('anomaly_rate', 0)}% anomaly rate) using {method}. "
            f"Anomalies were identified using both Z-score and IQR (Interquartile Range) methods."
        )

        key_factors = [
            {
                'factor': 'Statistical Thresholds',
                'importance': 'high',
                'description': f"Z-score threshold: ±2.5, IQR bounds: [{stats.get('lower_bound', 0):.1f}, {stats.get('upper_bound', 0):.1f}]",
                'impact': 'Projects outside these bounds are flagged as anomalies'
            },
            {
                'factor': 'Distribution Statistics',
                'importance': 'high',
                'description': f"Mean: {stats.get('mean', 0):.1f}, Median: {stats.get('median', 0):.1f}, StdDev: {stats.get('std_dev', 0):.1f}",
                'impact': 'These define what is considered "normal"'
            }
        ]

        decision_path = [
            '1. Calculate dataset statistics (mean, median, std dev, quartiles)',
            '2. Compute IQR bounds: Q1 - 1.5×IQR to Q3 + 1.5×IQR',
            '3. Calculate Z-scores for all projects',
            '4. Flag projects with |Z-score| > 2.5 OR outside IQR bounds',
            f'5. Identified {anomaly_count} anomalies requiring review'
        ]

        confidence_explanation = (
            f"Using dual methods (Z-score + IQR) provides robust anomaly detection. "
            f"Z-score identifies extreme values, while IQR is resistant to outliers in the distribution itself."
        )

        limitations = [
            'Requires at least 3 projects for meaningful statistical analysis',
            'Assumes approximately normal distribution of scores',
            'May flag legitimately exceptional (very good or very bad) projects',
            'Does not explain WHY a project is anomalous, only THAT it is'
        ]

        return {
            'summary': summary,
            'key_factors': key_factors,
            'decision_path': decision_path,
            'confidence_explanation': confidence_explanation,
            'limitations': limitations
        }

    def _explain_bias_detection(self, result: Dict[str, Any]) -> Dict[str, Any]:
        """Explain bias detection results."""
        bias_detected = result.get('bias_detected', False)
        pattern_count = result.get('pattern_count', 0)
        method = result.get('method', 'unknown')

        if bias_detected:
            summary = (
                f"Detected {pattern_count} bias pattern(s) using {method}. "
                f"The analysis uses the '80% rule' (disparate impact threshold) to identify "
                f"systematic differences in outcomes across demographic groups."
            )
        else:
            summary = (
                f"No bias patterns detected. All demographic groups show similar outcome distributions "
                f"within acceptable variance (80% rule compliance)."
            )

        key_factors = [
            {
                'factor': 'Disparate Impact Ratio',
                'importance': 'high',
                'description': 'Ratio of lowest-performing group to highest-performing group',
                'impact': 'Ratios below 0.80 indicate potential bias'
            },
            {
                'factor': 'Statistical Significance',
                'importance': 'high',
                'description': 'Z-score analysis to detect significant deviations from average',
                'impact': '|Z-score| > 2 suggests systematic difference, not random chance'
            }
        ]

        decision_path = [
            '1. Group projects by demographic characteristics',
            '2. Calculate average scores for each demographic group',
            '3. Compare lowest and highest scoring groups (disparate impact ratio)',
            '4. Calculate Z-scores for each group vs. overall average',
            '5. Flag groups with ratio < 0.80 or |Z-score| > 2 as biased'
        ]

        confidence_explanation = (
            "Bias detection uses well-established statistical methods from civil rights compliance. "
            "The 80% rule is a legal standard used by EEOC and HUD for identifying disparate impact."
        )

        limitations = [
            'Requires at least 10 projects for reliable bias detection',
            'Can only detect bias in explicitly recorded demographic data',
            'May not capture intersectional bias (multiple demographic factors)',
            'Statistical bias ≠ intentional discrimination (requires further investigation)'
        ]

        return {
            'summary': summary,
            'key_factors': key_factors,
            'decision_path': decision_path,
            'confidence_explanation': confidence_explanation,
            'limitations': limitations
        }

    def _explain_recommendations(self, result: Dict[str, Any]) -> Dict[str, Any]:
        """Explain recommendation optimization results."""
        total_recs = result.get('total_recommendations', 0)
        method = result.get('method', 'unknown')
        analysis = result.get('analysis', {})

        summary = (
            f"Generated {total_recs} recommendations using {method}. "
            f"This hybrid approach combines collaborative filtering (learning from similar projects), "
            f"content-based analysis (comparing to successful patterns), and context-aware adaptation "
            f"(considering user-specific constraints)."
        )

        key_factors = [
            {
                'factor': 'Successful Project Benchmarking',
                'importance': 'high',
                'description': f"Analyzed {analysis.get('successful_projects_analyzed', 0)} successful projects",
                'impact': f"Gap of {analysis.get('score_gap', 0)} points from successful average"
            },
            {
                'factor': 'Similar Project Analysis',
                'importance': 'medium',
                'description': f"Found {analysis.get('similar_projects_found', 0)} projects with similar characteristics",
                'impact': 'Learn what works for similar projects'
            }
        ]

        decision_path = [
            '1. Identify successful projects (EFS ≥ 75, approved)',
            '2. Find projects similar to current project (similarity > 0.7)',
            '3. Analyze score gaps and feature differences',
            '4. Generate recommendations by category (critical, improvement, benchmarking, peer)',
            f'5. Prioritize by impact and confidence, yielding {total_recs} recommendations'
        ]

        confidence_explanation = (
            "Each recommendation includes a confidence score (0.0-1.0) based on the strength of evidence "
            "from historical data and the similarity of matched projects."
        )

        limitations = [
            'Requires at least 3 historical projects for recommendations',
            'Quality depends on diversity and relevance of historical data',
            'May not account for unique market opportunities or constraints',
            'Recommendations are suggestions, not guarantees of success'
        ]

        return {
            'summary': summary,
            'key_factors': key_factors,
            'decision_path': decision_path,
            'confidence_explanation': confidence_explanation,
            'limitations': limitations
        }

    def _explain_approval_prediction(self, prediction: Dict[str, Any], project: Dict[str, Any]) -> Dict[str, Any]:
        """Explain approval likelihood prediction."""
        probability = prediction.get('approval_probability', 0)
        outcome = prediction.get('outcome_prediction', 'unknown')
        analysis = prediction.get('analysis', {})
        risk_factors = prediction.get('risk_factors', [])
        success_indicators = prediction.get('success_indicators', [])

        summary = (
            f"Predicted approval probability of {probability:.1%} ({outcome}) using similarity-based classification. "
            f"The model compared your project to {analysis.get('approved_projects', 0)} approved and "
            f"{analysis.get('rejected_projects', 0)} rejected historical projects, identifying "
            f"{len(risk_factors)} risk factors and {len(success_indicators)} success indicators."
        )

        key_factors = []

        # Add risk factors
        for rf in risk_factors[:3]:  # Top 3 risks
            key_factors.append({
                'factor': rf.get('factor', 'Unknown'),
                'importance': 'high' if rf.get('severity') == 'high' else 'medium',
                'description': rf.get('description', ''),
                'impact': f"Reduces probability by {abs(rf.get('impact', 0)):.1%}"
            })

        # Add success indicators
        for si in success_indicators[:2]:  # Top 2 successes
            key_factors.append({
                'factor': si.get('factor', 'Unknown'),
                'importance': 'high' if si.get('strength') == 'high' else 'medium',
                'description': si.get('description', ''),
                'impact': f"Increases probability by {si.get('impact', 0):.1%}"
            })

        decision_path = [
            f"1. Calculate similarity to {analysis.get('approved_projects', 0)} approved projects",
            f"2. Calculate similarity to {analysis.get('rejected_projects', 0)} rejected projects",
            f"3. Base probability from similarity ratio: {analysis.get('base_probability', 0):.1%}",
            f"4. Adjust with EFS score factor (30% weight): {analysis.get('efs_adjusted_probability', 0):.1%}",
            f"5. Apply risk adjustments ({analysis.get('risk_adjustment', 0):+.1%}) and success adjustments ({analysis.get('success_adjustment', 0):+.1%})",
            f"6. Final probability: {probability:.1%} → {outcome}"
        ]

        confidence_explanation = (
            f"Confidence of {prediction.get('confidence', 0):.1%} is based on data quality "
            f"({analysis.get('historical_projects_analyzed', 0)} historical projects) and similarity strength "
            f"(approved: {analysis.get('similarity_to_approved', 0):.1%}, rejected: {analysis.get('similarity_to_rejected', 0):.1%})."
        )

        limitations = [
            'Requires at least 10 historical projects with approval outcomes',
            'Needs balanced data (both approved and rejected examples)',
            'Probability is not a guarantee - many factors influence actual outcomes',
            'Historical patterns may not account for current market conditions or policy changes'
        ]

        recommendations_for_improvement = []
        if risk_factors:
            recommendations_for_improvement.append(
                f"Address top risk: {risk_factors[0].get('description', 'Improve weak areas')}"
            )
        if probability < 0.6:
            recommendations_for_improvement.append(
                "Consider strengthening project fundamentals before submission"
            )
        recommendations_for_improvement.append(
            "Review similar approved projects to identify success patterns"
        )

        return {
            'summary': summary,
            'key_factors': key_factors,
            'decision_path': decision_path,
            'confidence_explanation': confidence_explanation,
            'limitations': limitations,
            'recommendations_for_improvement': recommendations_for_improvement
        }

    def analyze_application_text(self, application_text: str,
                                application_type: str = 'project_description') -> Dict[str, Any]:
        """
        Analyze application text using statistical NLP methods.

        ML-002: Natural language processing for applications

        Args:
            application_text: The text to analyze (project description, justification, etc.)
            application_type: Type of application text being analyzed

        Returns:
            Dictionary with sentiment, key terms, readability, and quality scores
        """
        if not application_text or len(application_text.strip()) == 0:
            return {
                'error': 'Empty or invalid text provided',
                'text_quality': 'invalid'
            }

        # Clean and tokenize text
        cleaned_text = self._clean_text(application_text)
        words = cleaned_text.split()
        sentences = self._split_sentences(application_text)

        # Basic statistics
        word_count = len(words)
        sentence_count = len(sentences)
        char_count = len(application_text)

        # Calculate readability metrics
        readability = self._calculate_readability(words, sentences)

        # Extract key terms and topics
        key_terms = self._extract_key_terms(words)

        # Sentiment and tone analysis
        sentiment = self._analyze_sentiment(words)

        # Quality assessment
        quality = self._assess_text_quality(words, sentences, readability, sentiment)

        # Detect important entities (simplified without full NER)
        entities = self._extract_entities(application_text)

        # Generate recommendations
        recommendations = self._generate_text_recommendations(
            word_count, sentence_count, readability, quality, sentiment
        )

        return {
            'text_statistics': {
                'word_count': word_count,
                'sentence_count': sentence_count,
                'character_count': char_count,
                'avg_sentence_length': round(word_count / max(sentence_count, 1), 1),
                'avg_word_length': round(sum(len(w) for w in words) / max(len(words), 1), 1)
            },
            'readability': readability,
            'key_terms': key_terms,
            'sentiment': sentiment,
            'entities': entities,
            'quality': quality,
            'recommendations': recommendations,
            'analysis_type': application_type
        }

    def _clean_text(self, text: str) -> str:
        """Clean and normalize text."""
        # Convert to lowercase
        text = text.lower()
        # Remove special characters but keep spaces and basic punctuation
        text = re.sub(r'[^a-z0-9\s\.\,\!\?]', '', text)
        # Remove multiple spaces
        text = re.sub(r'\s+', ' ', text)
        return text.strip()

    def _split_sentences(self, text: str) -> List[str]:
        """Split text into sentences."""
        # Simple sentence splitting on periods, exclamation marks, question marks
        sentences = re.split(r'[.!?]+', text)
        return [s.strip() for s in sentences if s.strip()]

    def _calculate_readability(self, words: List[str], sentences: List[str]) -> Dict[str, Any]:
        """Calculate readability metrics (simplified Flesch-Kincaid style)."""
        word_count = len(words)
        sentence_count = max(len(sentences), 1)

        # Count syllables (simplified - count vowel groups)
        syllable_count = sum(self._count_syllables(word) for word in words)

        # Average sentence length
        avg_sentence_length = word_count / sentence_count

        # Average syllables per word
        avg_syllables_per_word = syllable_count / max(word_count, 1)

        # Simplified readability score (0-100, higher is easier to read)
        readability_score = max(0, min(100,
            206.835 - (1.015 * avg_sentence_length) - (84.6 * avg_syllables_per_word)
        ))

        # Grade level (simplified)
        grade_level = max(1,
            (0.39 * avg_sentence_length) + (11.8 * avg_syllables_per_word) - 15.59
        )

        return {
            'score': round(readability_score, 1),
            'grade_level': round(grade_level, 1),
            'difficulty': self._get_readability_label(readability_score),
            'avg_sentence_length': round(avg_sentence_length, 1),
            'avg_syllables_per_word': round(avg_syllables_per_word, 2)
        }

    def _count_syllables(self, word: str) -> int:
        """Count syllables in a word (simplified vowel counting)."""
        vowels = 'aeiouy'
        syllables = 0
        previous_was_vowel = False

        for char in word.lower():
            is_vowel = char in vowels
            if is_vowel and not previous_was_vowel:
                syllables += 1
            previous_was_vowel = is_vowel

        # Ensure at least one syllable per word
        return max(1, syllables)

    def _get_readability_label(self, score: float) -> str:
        """Get readability difficulty label."""
        if score >= 90:
            return 'Very Easy'
        elif score >= 80:
            return 'Easy'
        elif score >= 70:
            return 'Fairly Easy'
        elif score >= 60:
            return 'Standard'
        elif score >= 50:
            return 'Fairly Difficult'
        elif score >= 30:
            return 'Difficult'
        else:
            return 'Very Difficult'

    def _extract_key_terms(self, words: List[str]) -> List[Dict[str, Any]]:
        """Extract key terms using frequency analysis."""
        # Common stop words to filter out
        stop_words = set([
            'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
            'of', 'with', 'by', 'from', 'up', 'about', 'into', 'through', 'during',
            'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
            'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might',
            'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they'
        ])

        # Count word frequencies
        word_freq = {}
        for word in words:
            if word not in stop_words and len(word) > 2:
                word_freq[word] = word_freq.get(word, 0) + 1

        # Sort by frequency
        sorted_terms = sorted(word_freq.items(), key=lambda x: x[1], reverse=True)

        # Return top 10 key terms
        return [
            {
                'term': term,
                'frequency': freq,
                'importance': 'high' if freq >= 5 else 'medium' if freq >= 3 else 'low'
            }
            for term, freq in sorted_terms[:10]
        ]

    def _analyze_sentiment(self, words: List[str]) -> Dict[str, Any]:
        """Analyze sentiment using word lists (simplified sentiment analysis)."""
        # Positive words
        positive_words = set([
            'affordable', 'excellent', 'strong', 'successful', 'effective', 'quality',
            'innovative', 'sustainable', 'opportunity', 'benefit', 'improve', 'growth',
            'success', 'positive', 'good', 'great', 'best', 'outstanding', 'superior',
            'community', 'support', 'collaboration', 'partnership', 'commitment'
        ])

        # Negative words
        negative_words = set([
            'poor', 'weak', 'inadequate', 'insufficient', 'problem', 'challenge',
            'difficult', 'limited', 'lack', 'barrier', 'risk', 'concern', 'issue',
            'deficient', 'shortage', 'crisis', 'failure', 'negative', 'bad', 'worse'
        ])

        # Count sentiment words
        positive_count = sum(1 for word in words if word in positive_words)
        negative_count = sum(1 for word in words if word in negative_words)
        total_count = len(words)

        # Calculate sentiment score (-1 to 1)
        if total_count == 0:
            sentiment_score = 0
        else:
            sentiment_score = (positive_count - negative_count) / total_count * 10

        # Determine overall sentiment
        if sentiment_score > 0.5:
            overall_sentiment = 'positive'
        elif sentiment_score < -0.5:
            overall_sentiment = 'negative'
        else:
            overall_sentiment = 'neutral'

        return {
            'score': round(sentiment_score, 3),
            'overall': overall_sentiment,
            'positive_words': positive_count,
            'negative_words': negative_count,
            'confidence': min(1.0, (positive_count + negative_count) / max(total_count / 10, 1))
        }

    def _extract_entities(self, text: str) -> Dict[str, List[str]]:
        """Extract entities using pattern matching (simplified NER)."""
        entities = {
            'dollar_amounts': [],
            'percentages': [],
            'locations': [],
            'organizations': []
        }

        # Extract dollar amounts
        dollar_pattern = r'\$\s*\d[\d,]*(?:\.\d{2})?(?:\s*(?:million|billion|thousand|M|B|K))?'
        entities['dollar_amounts'] = re.findall(dollar_pattern, text, re.IGNORECASE)

        # Extract percentages
        percentage_pattern = r'\d+(?:\.\d+)?%'
        entities['percentages'] = re.findall(percentage_pattern, text)

        # Extract common location patterns (cities with state abbreviations)
        location_pattern = r'\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?,\s*[A-Z]{2}\b'
        entities['locations'] = re.findall(location_pattern, text)

        # Extract potential organization names (capitalized words)
        org_pattern = r'\b(?:[A-Z][a-z]+\s+){1,3}(?:Corporation|Corp|Company|Co|LLC|Inc|Foundation|Authority|Agency)\b'
        entities['organizations'] = re.findall(org_pattern, text)

        return entities

    def _assess_text_quality(self, words: List[str], sentences: List[str],
                           readability: Dict[str, Any], sentiment: Dict[str, Any]) -> Dict[str, Any]:
        """Assess overall text quality."""
        quality_score = 0
        factors = []

        # Length check (should be substantial but not too verbose)
        word_count = len(words)
        if 100 <= word_count <= 500:
            quality_score += 25
            factors.append('Appropriate length')
        elif word_count < 100:
            factors.append('Too brief - add more detail')
        else:
            factors.append('Too verbose - consider condensing')

        # Readability check
        if 60 <= readability['score'] <= 80:
            quality_score += 25
            factors.append('Good readability')
        elif readability['score'] < 50:
            factors.append('Difficult to read - simplify language')
        else:
            factors.append('Very simple - may lack depth')

        # Sentiment check (should be positive for applications)
        if sentiment['overall'] == 'positive':
            quality_score += 25
            factors.append('Positive tone')
        elif sentiment['overall'] == 'neutral':
            quality_score += 15
            factors.append('Neutral tone - consider more positive framing')
        else:
            factors.append('Negative tone - reframe challenges as opportunities')

        # Diversity check (unique words)
        unique_word_ratio = len(set(words)) / max(len(words), 1)
        if unique_word_ratio > 0.5:
            quality_score += 25
            factors.append('Good vocabulary diversity')
        else:
            factors.append('Repetitive - vary word choice')

        # Overall grade
        if quality_score >= 80:
            grade = 'Excellent'
        elif quality_score >= 60:
            grade = 'Good'
        elif quality_score >= 40:
            grade = 'Fair'
        else:
            grade = 'Needs Improvement'

        return {
            'score': quality_score,
            'grade': grade,
            'factors': factors
        }

    def _generate_text_recommendations(self, word_count: int, sentence_count: int,
                                      readability: Dict[str, Any], quality: Dict[str, Any],
                                      sentiment: Dict[str, Any]) -> List[str]:
        """Generate recommendations for improving application text."""
        recommendations = []

        if word_count < 100:
            recommendations.append("Add more detail to strengthen your application (aim for 150-400 words)")
        elif word_count > 500:
            recommendations.append("Consider condensing your text to focus on key points")

        if readability['score'] < 60:
            recommendations.append("Simplify sentence structure to improve readability")

        if sentiment['overall'] != 'positive':
            recommendations.append("Use more positive language to frame your project's benefits")

        if quality['score'] < 60:
            recommendations.append("Strengthen your application by addressing: " + ", ".join(quality['factors'][:2]))

        if not recommendations:
            recommendations.append("Your application text is well-written and effective")

        return recommendations

    def update_with_feedback(self, prediction_id: str, prediction_type: str,
                           actual_outcome: Any, feedback_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Update ML models with actual outcomes for continuous learning.

        ML-007: Continuous learning from new data

        Args:
            prediction_id: Unique identifier for the prediction
            prediction_type: Type of prediction ('efs', 'approval', 'recommendation')
            actual_outcome: The actual outcome that occurred
            feedback_data: Additional feedback data (project details, context, etc.)

        Returns:
            Dictionary with update status and model performance metrics
        """
        feedback_entry = {
            'prediction_id': prediction_id,
            'prediction_type': prediction_type,
            'actual_outcome': actual_outcome,
            'predicted_outcome': feedback_data.get('predicted_outcome'),
            'timestamp': datetime.now().isoformat(),
            'project_data': feedback_data.get('project_data', {}),
            'context': feedback_data.get('context', {})
        }

        # Store feedback
        self.feedback_data.append(feedback_entry)

        # Update performance metrics based on prediction type
        if prediction_type == 'efs':
            return self._update_efs_model(feedback_entry)
        elif prediction_type == 'approval':
            return self._update_approval_model(feedback_entry)
        elif prediction_type == 'recommendation':
            return self._update_recommendation_model(feedback_entry)
        else:
            return {
                'success': False,
                'message': f'Unknown prediction type: {prediction_type}',
                'feedback_stored': True
            }

    def _update_efs_model(self, feedback: Dict[str, Any]) -> Dict[str, Any]:
        """Update EFS prediction model with feedback."""
        predicted = feedback.get('predicted_outcome')
        actual = feedback.get('actual_outcome')

        if predicted is None or actual is None:
            return {'success': False, 'message': 'Missing predicted or actual outcome'}

        # Update metrics
        self.model_performance_metrics['efs_predictions']['total'] += 1

        # Calculate error
        error = abs(predicted - actual)
        mae = self.model_performance_metrics['efs_predictions']['mae']
        total = self.model_performance_metrics['efs_predictions']['total']

        # Update running MAE (Mean Absolute Error)
        new_mae = ((mae * (total - 1)) + error) / total
        self.model_performance_metrics['efs_predictions']['mae'] = new_mae

        # Consider prediction "correct" if within 5 points
        if error <= 5:
            self.model_performance_metrics['efs_predictions']['correct'] += 1

        accuracy = (
            self.model_performance_metrics['efs_predictions']['correct'] /
            self.model_performance_metrics['efs_predictions']['total']
        )

        return {
            'success': True,
            'message': 'EFS model updated with feedback',
            'prediction_error': round(error, 2),
            'model_performance': {
                'total_predictions': total,
                'mean_absolute_error': round(new_mae, 2),
                'accuracy_within_5_points': round(accuracy * 100, 1)
            },
            'recommendation': self._generate_model_improvement_recommendation('efs', new_mae, accuracy)
        }

    def _update_approval_model(self, feedback: Dict[str, Any]) -> Dict[str, Any]:
        """Update approval prediction model with feedback."""
        predicted_probability = feedback.get('predicted_outcome')
        actual_approved = feedback.get('actual_outcome')

        if predicted_probability is None or actual_approved is None:
            return {'success': False, 'message': 'Missing predicted probability or actual outcome'}

        # Update metrics
        self.model_performance_metrics['approval_predictions']['total'] += 1

        # Convert probability to binary prediction (>= 0.5 = approved)
        predicted_approved = predicted_probability >= 0.5
        correct = predicted_approved == actual_approved

        if correct:
            self.model_performance_metrics['approval_predictions']['correct'] += 1

        total = self.model_performance_metrics['approval_predictions']['total']
        accuracy = (
            self.model_performance_metrics['approval_predictions']['correct'] / total
        )
        self.model_performance_metrics['approval_predictions']['accuracy'] = accuracy

        return {
            'success': True,
            'message': 'Approval model updated with feedback',
            'predicted': predicted_approved,
            'actual': actual_approved,
            'correct': correct,
            'model_performance': {
                'total_predictions': total,
                'accuracy': round(accuracy * 100, 1),
                'correct_predictions': self.model_performance_metrics['approval_predictions']['correct']
            },
            'recommendation': self._generate_model_improvement_recommendation('approval', 0, accuracy)
        }

    def _update_recommendation_model(self, feedback: Dict[str, Any]) -> Dict[str, Any]:
        """Update recommendation model with feedback."""
        recommendations_followed = feedback.get('actual_outcome', {}).get('followed', [])
        outcome_successful = feedback.get('actual_outcome', {}).get('successful', False)

        # Update metrics
        self.model_performance_metrics['recommendations_followed']['total'] += 1

        if outcome_successful:
            self.model_performance_metrics['recommendations_followed']['successful'] += 1

        total = self.model_performance_metrics['recommendations_followed']['total']
        success_rate = (
            self.model_performance_metrics['recommendations_followed']['successful'] / total
        )
        self.model_performance_metrics['recommendations_followed']['rate'] = success_rate

        return {
            'success': True,
            'message': 'Recommendation model updated with feedback',
            'recommendations_followed': len(recommendations_followed),
            'outcome_successful': outcome_successful,
            'model_performance': {
                'total_recommendations': total,
                'success_rate': round(success_rate * 100, 1),
                'successful_outcomes': self.model_performance_metrics['recommendations_followed']['successful']
            },
            'recommendation': self._generate_model_improvement_recommendation('recommendation', 0, success_rate)
        }

    def _generate_model_improvement_recommendation(self, model_type: str,
                                                   error: float, accuracy: float) -> str:
        """Generate recommendations for model improvement based on performance."""
        if model_type == 'efs':
            if error > 10:
                return "High MAE detected - consider expanding historical dataset or refining similarity calculation"
            elif error > 5:
                return "Moderate MAE - model performing adequately, continue collecting feedback"
            else:
                return "Low MAE - model performing well, maintain current approach"

        elif model_type == 'approval':
            if accuracy < 0.6:
                return "Low accuracy - consider adding more features or expanding training data"
            elif accuracy < 0.75:
                return "Moderate accuracy - model needs improvement, collect more balanced examples"
            else:
                return "Good accuracy - model performing well, continue monitoring"

        elif model_type == 'recommendation':
            if accuracy < 0.5:
                return "Low success rate - review recommendation criteria and success definitions"
            elif accuracy < 0.7:
                return "Moderate success rate - recommendations need refinement"
            else:
                return "High success rate - recommendations are effective"

        return "Continue collecting feedback for model improvement"

    def get_model_performance(self) -> Dict[str, Any]:
        """
        Get current model performance metrics.

        ML-007: Continuous learning performance tracking

        Returns:
            Dictionary with performance metrics for all ML models
        """
        return {
            'total_feedback_entries': len(self.feedback_data),
            'models': {
                'efs_prediction': {
                    'total_predictions': self.model_performance_metrics['efs_predictions']['total'],
                    'mean_absolute_error': round(self.model_performance_metrics['efs_predictions']['mae'], 2),
                    'accuracy_within_5_points': round(
                        (self.model_performance_metrics['efs_predictions']['correct'] /
                         max(self.model_performance_metrics['efs_predictions']['total'], 1)) * 100, 1
                    ),
                    'status': self._get_model_status('efs')
                },
                'approval_prediction': {
                    'total_predictions': self.model_performance_metrics['approval_predictions']['total'],
                    'accuracy': round(self.model_performance_metrics['approval_predictions']['accuracy'] * 100, 1),
                    'correct_predictions': self.model_performance_metrics['approval_predictions']['correct'],
                    'status': self._get_model_status('approval')
                },
                'recommendation_system': {
                    'total_recommendations': self.model_performance_metrics['recommendations_followed']['total'],
                    'success_rate': round(self.model_performance_metrics['recommendations_followed']['rate'] * 100, 1),
                    'successful_outcomes': self.model_performance_metrics['recommendations_followed']['successful'],
                    'status': self._get_model_status('recommendation')
                }
            },
            'learning_status': self._get_learning_status(),
            'recommendations': self._get_overall_recommendations()
        }

    def _get_model_status(self, model_type: str) -> str:
        """Get status of a specific model based on performance."""
        if model_type == 'efs':
            mae = self.model_performance_metrics['efs_predictions']['mae']
            if mae == 0:
                return 'No data'
            elif mae < 5:
                return 'Excellent'
            elif mae < 10:
                return 'Good'
            else:
                return 'Needs improvement'

        elif model_type == 'approval':
            accuracy = self.model_performance_metrics['approval_predictions']['accuracy']
            if accuracy == 0:
                return 'No data'
            elif accuracy >= 0.75:
                return 'Excellent'
            elif accuracy >= 0.6:
                return 'Good'
            else:
                return 'Needs improvement'

        elif model_type == 'recommendation':
            rate = self.model_performance_metrics['recommendations_followed']['rate']
            if rate == 0:
                return 'No data'
            elif rate >= 0.7:
                return 'Excellent'
            elif rate >= 0.5:
                return 'Good'
            else:
                return 'Needs improvement'

        return 'Unknown'

    def _get_learning_status(self) -> str:
        """Get overall learning status."""
        total_feedback = len(self.feedback_data)

        if total_feedback == 0:
            return 'No feedback data - models not yet learning'
        elif total_feedback < 10:
            return 'Early learning phase - collecting initial feedback'
        elif total_feedback < 50:
            return 'Active learning - building model performance'
        else:
            return 'Mature learning - models continuously improving'

    def _get_overall_recommendations(self) -> List[str]:
        """Get overall recommendations for the ML system."""
        recommendations = []
        total_feedback = len(self.feedback_data)

        if total_feedback == 0:
            recommendations.append("Start collecting feedback on predictions to enable learning")
        elif total_feedback < 20:
            recommendations.append("Continue collecting diverse feedback to improve model performance")

        # Check each model
        if self.model_performance_metrics['efs_predictions']['mae'] > 10:
            recommendations.append("EFS model needs improvement - expand historical dataset")

        if self.model_performance_metrics['approval_predictions']['accuracy'] < 0.6:
            recommendations.append("Approval model accuracy is low - collect more balanced training data")

        if self.model_performance_metrics['recommendations_followed']['rate'] < 0.5:
            recommendations.append("Recommendation success rate is low - review recommendation criteria")

        if not recommendations:
            recommendations.append("All models performing well - continue current approach")

        return recommendations


# Singleton instance
ml_service = MLService()
