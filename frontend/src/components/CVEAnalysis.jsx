import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Progress } from '@/components/ui/progress.jsx';
import { TrendingUp, Plus, Trash2, Award, Settings } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function CVEAnalysis() {
  const [projects, setProjects] = useState([
    {
      name: '',
      project_size: '',
      developer_experience: '',
      financial_strength: '',
      community_support: '',
      median_income_ratio: ''
    }
  ]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [weightPresets, setWeightPresets] = useState(null);
  const [selectedPreset, setSelectedPreset] = useState('balanced');

  useEffect(() => {
    fetchWeightPresets();
  }, []);

  const fetchWeightPresets = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/cve/weights/presets`);
      const data = await response.json();
      setWeightPresets(data);
    } catch (error) {
      console.error('Error fetching weight presets:', error);
    }
  };

  const addProject = () => {
    setProjects([
      ...projects,
      {
        name: '',
        project_size: '',
        developer_experience: '',
        financial_strength: '',
        community_support: '',
        median_income_ratio: ''
      }
    ]);
  };

  const removeProject = (index) => {
    if (projects.length > 1) {
      setProjects(projects.filter((_, i) => i !== index));
    }
  };

  const updateProject = (index, field, value) => {
    const updated = [...projects];
    updated[index][field] = value;
    setProjects(updated);
  };

  const loadSampleData = () => {
    setProjects([
      {
        name: 'Downtown Family Housing',
        project_size: '75',
        developer_experience: '10',
        financial_strength: '0.9',
        community_support: '0.85',
        median_income_ratio: '0.65'
      },
      {
        name: 'Suburban Senior Living',
        project_size: '50',
        developer_experience: '5',
        financial_strength: '0.7',
        community_support: '0.8',
        median_income_ratio: '0.6'
      },
      {
        name: 'Rural Mixed-Income',
        project_size: '40',
        developer_experience: '8',
        financial_strength: '0.75',
        community_support: '0.9',
        median_income_ratio: '0.55'
      }
    ]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Convert string values to numbers
      const formattedProjects = projects.map(p => ({
        name: p.name,
        project_size: parseInt(p.project_size) || 0,
        developer_experience: parseInt(p.developer_experience) || 0,
        financial_strength: parseFloat(p.financial_strength) || 0,
        community_support: parseFloat(p.community_support) || 0,
        median_income_ratio: parseFloat(p.median_income_ratio) || 0
      }));

      // Use custom weights endpoint if a non-balanced preset is selected
      const endpoint = selectedPreset !== 'balanced'
        ? `${API_BASE_URL}/api/compare/custom`
        : `${API_BASE_URL}/api/compare`;

      const payload = selectedPreset !== 'balanced'
        ? {
            projects: formattedProjects,
            preset: selectedPreset
          }
        : { projects: formattedProjects };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error('Error comparing projects:', error);
      setResult({ error: 'Analysis failed. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async () => {
    if (!result || result.error) return;

    setExporting(true);
    try {
      const formattedProjects = projects.map(p => ({
        name: p.name,
        project_size: parseInt(p.project_size) || 0,
        developer_experience: parseInt(p.developer_experience) || 0,
        financial_strength: parseFloat(p.financial_strength) || 0,
        community_support: parseFloat(p.community_support) || 0,
        median_income_ratio: parseFloat(p.median_income_ratio) || 0
      }));

      const response = await fetch(`${API_BASE_URL}/api/export/cve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ projects: formattedProjects }),
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `CVE_Comparison_${new Date().toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        console.error('Export failed');
      }
    } catch (error) {
      console.error('Error exporting:', error);
    } finally {
      setExporting(false);
    }
  };

  const getRankColor = (rank) => {
    if (rank === 1) return 'bg-yellow-100 border-yellow-300 text-yellow-900';
    if (rank === 2) return 'bg-gray-100 border-gray-300 text-gray-900';
    if (rank === 3) return 'bg-orange-100 border-orange-300 text-orange-900';
    return 'bg-slate-100 border-slate-300 text-slate-900';
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
          Comparative Viability Engine (CVE)
        </h2>
        <p className="text-slate-600 dark:text-slate-400">
          Compare multiple LIHTC projects side-by-side using AI-powered, bias-free analysis.
          <strong className="text-slate-900 dark:text-white"> Because AI has no skin in the game</strong>,
          rankings are based purely on objective criteria.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Project Comparison</CardTitle>
          <CardDescription>
            Add 2 or more projects to compare their viability using the CVE algorithm
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* CVE Weight Preset Selector */}
            {weightPresets && (
              <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center space-x-2">
                    <Settings className="w-4 h-4" />
                    <span>Scoring Criteria Weights</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="weight-preset">Select Weight Preset</Label>
                      <Select value={selectedPreset} onValueChange={setSelectedPreset}>
                        <SelectTrigger id="weight-preset">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(weightPresets.default_presets || {}).map(([key, preset]) => (
                            <SelectItem key={key} value={key}>
                              {preset.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {weightPresets.default_presets && weightPresets.default_presets[selectedPreset] && (
                      <div className="text-xs text-slate-600 dark:text-slate-400">
                        <p className="font-medium mb-1">
                          {weightPresets.default_presets[selectedPreset].description}
                        </p>
                        <div className="mt-2 space-y-1">
                          <p className="font-semibold">Weights:</p>
                          {Object.entries(weightPresets.default_presets[selectedPreset].weights).map(([key, value]) => (
                            <div key={key} className="flex justify-between">
                              <span className="capitalize">{key.replace(/_/g, ' ')}:</span>
                              <span className="font-medium">{(value * 100).toFixed(0)}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
            {projects.map((project, index) => (
              <Card key={index} className="bg-slate-50 dark:bg-slate-800/50">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Project {index + 1}</CardTitle>
                    {projects.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeProject(index)}
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Project Name</Label>
                      <Input
                        type="text"
                        value={project.name}
                        onChange={(e) => updateProject(index, 'name', e.target.value)}
                        placeholder="e.g., Downtown Housing"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Project Size (units)</Label>
                      <Input
                        type="number"
                        value={project.project_size}
                        onChange={(e) => updateProject(index, 'project_size', e.target.value)}
                        placeholder="e.g., 50"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Developer Experience (years)</Label>
                      <Input
                        type="number"
                        value={project.developer_experience}
                        onChange={(e) => updateProject(index, 'developer_experience', e.target.value)}
                        placeholder="e.g., 10"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Financial Strength (0-1)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        max="1"
                        value={project.financial_strength}
                        onChange={(e) => updateProject(index, 'financial_strength', e.target.value)}
                        placeholder="e.g., 0.75"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Community Support (0-1)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        max="1"
                        value={project.community_support}
                        onChange={(e) => updateProject(index, 'community_support', e.target.value)}
                        placeholder="e.g., 0.85"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Income Ratio (0-1)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        max="1"
                        value={project.median_income_ratio}
                        onChange={(e) => updateProject(index, 'median_income_ratio', e.target.value)}
                        placeholder="e.g., 0.60"
                        required
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            <div className="flex space-x-4">
              <Button type="button" variant="outline" onClick={addProject}>
                <Plus className="w-4 h-4 mr-2" />
                Add Another Project
              </Button>
              <Button type="button" variant="outline" onClick={loadSampleData}>
                Load Sample Projects
              </Button>
              <Button type="submit" disabled={loading || projects.length < 2}>
                <TrendingUp className="w-4 h-4 mr-2" />
                {loading ? 'Comparing...' : 'Compare Projects'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {result && !result.error && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>CVE Comparison Results</CardTitle>
                <CardDescription>
                  Projects ranked by Comparative Viability Engine score
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportExcel}
                disabled={exporting}
              >
                {exporting ? 'Exporting...' : 'Export to Excel'}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 gap-6">
              {result.ranked_projects?.map((project, index) => (
                <Card key={index} className={`border-2 ${getRankColor(project.rank)}`}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        {project.rank === 1 && <Award className="w-6 h-6 text-yellow-600" />}
                        <div>
                          <CardTitle className="text-xl">{project.name}</CardTitle>
                          <CardDescription>
                            Rank #{project.rank} • Percentile: {project.percentile}%
                          </CardDescription>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-3xl font-bold">{(project.cve_score * 100).toFixed(1)}</div>
                        <div className="text-sm text-slate-600">CVE Score</div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {Object.entries(project.criteria_breakdown || {}).map(([key, value]) => (
                        <div key={key} className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="capitalize">
                              {key.replace(/_/g, ' ')}:
                            </span>
                            <span className="font-medium">{(value * 100).toFixed(0)}%</span>
                          </div>
                          <Progress value={value * 100} className="h-2" />
                        </div>
                      ))}
                    </div>

                    <div className="pt-4 border-t">
                      <div className="text-sm text-slate-600 dark:text-slate-400 space-y-1">
                        <p>
                          <strong>EFS Score:</strong> {(project.efs_analysis?.efs_score * 100).toFixed(1)}
                          <Badge variant="outline" className="ml-2">
                            {project.efs_analysis?.friction_level}
                          </Badge>
                        </p>
                        <p>
                          <strong>Project Size:</strong> {project.project_size} units •
                          <strong className="ml-2">Experience:</strong> {project.developer_experience} years
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 text-center">
              Analysis Date: {new Date(result.analysis_date).toLocaleString()} •
              {result.total_projects} projects compared
            </div>
          </CardContent>
        </Card>
      )}

      {result?.error && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-red-600 dark:text-red-400">{result.error}</div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default CVEAnalysis;
