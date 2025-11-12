import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';
import { Checkbox } from '@/components/ui/checkbox.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { ArrowLeft, Plus, Trash2, Download, Save, FileText, Calendar, Filter, Database, RefreshCw, Eye } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function ReportBuilder() {
  const navigate = useNavigate();
  const [reportName, setReportName] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [reportType, setReportType] = useState('custom');
  const [loading, setLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [savedReports, setSavedReports] = useState([]);
  const [previewData, setPreviewData] = useState(null);

  // Data source selection
  const [selectedDataSources, setSelectedDataSources] = useState({
    projects: true,
    efs_analyses: false,
    cve_analyses: false,
    bias_detections: false,
    audit_logs: false,
    users: false
  });

  // Columns/fields selection
  const [selectedColumns, setSelectedColumns] = useState([]);

  // Filters
  const [filters, setFilters] = useState([]);

  // Sorting
  const [sortField, setSortField] = useState('created_at');
  const [sortDirection, setSortDirection] = useState('desc');

  // Grouping
  const [groupBy, setGroupBy] = useState('');

  // Available fields based on data source
  const availableFields = {
    projects: ['id', 'name', 'location', 'status', 'created_at', 'updated_at'],
    efs_analyses: ['id', 'project_id', 'efs_score', 'risk_level', 'created_at'],
    cve_analyses: ['id', 'cve_score', 'ranking', 'created_at'],
    bias_detections: ['id', 'overall_score', 'severity', 'created_at'],
    audit_logs: ['id', 'user_id', 'action', 'resource', 'timestamp'],
    users: ['id', 'email', 'first_name', 'last_name', 'is_active', 'created_at']
  };

  useEffect(() => {
    fetchSavedReports();
  }, []);

  useEffect(() => {
    // Update available columns when data sources change
    const fields = [];
    Object.keys(selectedDataSources).forEach(source => {
      if (selectedDataSources[source]) {
        availableFields[source].forEach(field => {
          fields.push(`${source}.${field}`);
        });
      }
    });
    // Reset selected columns if they're not available anymore
    setSelectedColumns(prev => prev.filter(col => fields.includes(col)));
  }, [selectedDataSources]);

  const fetchSavedReports = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/reports/schedules`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setSavedReports(data.schedules || []);
      }
    } catch (err) {
      console.error('Error fetching saved reports:', err);
    }
  };

  const handleDataSourceToggle = (source) => {
    setSelectedDataSources(prev => ({
      ...prev,
      [source]: !prev[source]
    }));
  };

  const handleColumnToggle = (column) => {
    setSelectedColumns(prev => {
      if (prev.includes(column)) {
        return prev.filter(c => c !== column);
      } else {
        return [...prev, column];
      }
    });
  };

  const addFilter = () => {
    setFilters(prev => [...prev, {
      field: '',
      operator: 'equals',
      value: ''
    }]);
  };

  const updateFilter = (index, key, value) => {
    setFilters(prev => {
      const newFilters = [...prev];
      newFilters[index][key] = value;
      return newFilters;
    });
  };

  const removeFilter = (index) => {
    setFilters(prev => prev.filter((_, i) => i !== index));
  };

  const handlePreview = async () => {
    if (selectedColumns.length === 0) {
      alert('Please select at least one column');
      return;
    }

    setPreviewLoading(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/reports/custom`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: reportName || 'Untitled Report',
          data_sources: Object.keys(selectedDataSources).filter(k => selectedDataSources[k]),
          columns: selectedColumns,
          filters: filters.filter(f => f.field && f.value),
          sort_by: sortField,
          sort_direction: sortDirection,
          group_by: groupBy,
          limit: 10 // Preview limit
        })
      });

      if (response.ok) {
        const data = await response.json();
        setPreviewData(data);
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Failed to generate preview');
      }
    } catch (err) {
      console.error('Preview error:', err);
      alert('Failed to generate preview');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSave = async () => {
    if (!reportName) {
      alert('Please enter a report name');
      return;
    }

    if (selectedColumns.length === 0) {
      alert('Please select at least one column');
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/reports/schedules`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: reportName,
          description: reportDescription,
          report_type: reportType,
          config: {
            data_sources: Object.keys(selectedDataSources).filter(k => selectedDataSources[k]),
            columns: selectedColumns,
            filters: filters.filter(f => f.field && f.value),
            sort_by: sortField,
            sort_direction: sortDirection,
            group_by: groupBy
          },
          frequency: 'manual' // Default to manual
        })
      });

      if (response.ok) {
        alert('Report saved successfully');
        fetchSavedReports();
        // Reset form
        setReportName('');
        setReportDescription('');
        setSelectedColumns([]);
        setFilters([]);
        setPreviewData(null);
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Failed to save report');
      }
    } catch (err) {
      console.error('Save error:', err);
      alert('Failed to save report');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format = 'excel') => {
    if (selectedColumns.length === 0) {
      alert('Please select at least one column');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/reports/custom`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: reportName || 'Custom Report',
          data_sources: Object.keys(selectedDataSources).filter(k => selectedDataSources[k]),
          columns: selectedColumns,
          filters: filters.filter(f => f.field && f.value),
          sort_by: sortField,
          sort_direction: sortDirection,
          group_by: groupBy,
          format: format
        })
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${reportName || 'custom_report'}_${new Date().toISOString().split('T')[0]}.${format === 'excel' ? 'xlsx' : 'csv'}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Failed to export report');
      }
    } catch (err) {
      console.error('Export error:', err);
      alert('Failed to export report');
    }
  };

  const getAvailableColumns = () => {
    const columns = [];
    Object.keys(selectedDataSources).forEach(source => {
      if (selectedDataSources[source]) {
        availableFields[source].forEach(field => {
          columns.push({
            value: `${source}.${field}`,
            label: `${source}.${field}`.replace('_', ' ')
          });
        });
      }
    });
    return columns;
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
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Custom Report Builder</h2>
              <p className="text-slate-600 dark:text-slate-400 mt-1">
                Create custom reports with flexible data selection and filtering
              </p>
            </div>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" onClick={() => handleExport('excel')}>
              <Download className="w-4 h-4 mr-2" />
              Export Excel
            </Button>
            <Button variant="outline" onClick={() => handleExport('csv')}>
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
            <Button onClick={handleSave} disabled={loading}>
              {loading ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Save Report
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6">
          {/* Left Panel - Configuration */}
          <div className="col-span-2 space-y-6">
            {/* Report Details */}
            <Card>
              <CardHeader>
                <CardTitle>Report Details</CardTitle>
                <CardDescription>Basic information about your report</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="report-name">Report Name *</Label>
                  <Input
                    id="report-name"
                    placeholder="e.g., Monthly Project Summary"
                    value={reportName}
                    onChange={(e) => setReportName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="report-description">Description</Label>
                  <Input
                    id="report-description"
                    placeholder="Brief description of this report"
                    value={reportDescription}
                    onChange={(e) => setReportDescription(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="report-type">Report Type</Label>
                  <Select value={reportType} onValueChange={setReportType}>
                    <SelectTrigger id="report-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="custom">Custom</SelectItem>
                      <SelectItem value="summary">Summary</SelectItem>
                      <SelectItem value="detailed">Detailed</SelectItem>
                      <SelectItem value="analytical">Analytical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Data Sources */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Database className="w-4 h-4 mr-2" />
                  Data Sources
                </CardTitle>
                <CardDescription>Select which data to include in your report</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  {Object.keys(selectedDataSources).map(source => (
                    <div key={source} className="flex items-center space-x-2">
                      <Checkbox
                        id={source}
                        checked={selectedDataSources[source]}
                        onCheckedChange={() => handleDataSourceToggle(source)}
                      />
                      <label
                        htmlFor={source}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                      >
                        {source.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </label>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Columns */}
            <Card>
              <CardHeader>
                <CardTitle>Columns</CardTitle>
                <CardDescription>
                  Select fields to include ({selectedColumns.length} selected)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                  {getAvailableColumns().map(col => (
                    <div key={col.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={col.value}
                        checked={selectedColumns.includes(col.value)}
                        onCheckedChange={() => handleColumnToggle(col.value)}
                      />
                      <label
                        htmlFor={col.value}
                        className="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                      >
                        {col.label}
                      </label>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Filters */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center">
                      <Filter className="w-4 h-4 mr-2" />
                      Filters
                    </CardTitle>
                    <CardDescription>Add conditions to filter your data</CardDescription>
                  </div>
                  <Button size="sm" variant="outline" onClick={addFilter}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Filter
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {filters.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-4">
                    No filters added. Click "Add Filter" to create one.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {filters.map((filter, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <Select
                          value={filter.field}
                          onValueChange={(value) => updateFilter(index, 'field', value)}
                        >
                          <SelectTrigger className="flex-1">
                            <SelectValue placeholder="Field" />
                          </SelectTrigger>
                          <SelectContent>
                            {getAvailableColumns().map(col => (
                              <SelectItem key={col.value} value={col.value}>
                                {col.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Select
                          value={filter.operator}
                          onValueChange={(value) => updateFilter(index, 'operator', value)}
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="equals">Equals</SelectItem>
                            <SelectItem value="not_equals">Not Equals</SelectItem>
                            <SelectItem value="contains">Contains</SelectItem>
                            <SelectItem value="greater_than">Greater Than</SelectItem>
                            <SelectItem value="less_than">Less Than</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input
                          placeholder="Value"
                          value={filter.value}
                          onChange={(e) => updateFilter(index, 'value', e.target.value)}
                          className="flex-1"
                        />
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => removeFilter(index)}
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Sorting & Grouping */}
            <Card>
              <CardHeader>
                <CardTitle>Sorting & Grouping</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Sort By</Label>
                    <Select value={sortField} onValueChange={setSortField}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {getAvailableColumns().map(col => (
                          <SelectItem key={col.value} value={col.value}>
                            {col.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Direction</Label>
                    <Select value={sortDirection} onValueChange={setSortDirection}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="asc">Ascending</SelectItem>
                        <SelectItem value="desc">Descending</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Group By (Optional)</Label>
                  <Select value={groupBy} onValueChange={setGroupBy}>
                    <SelectTrigger>
                      <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">None</SelectItem>
                      {getAvailableColumns().map(col => (
                        <SelectItem key={col.value} value={col.value}>
                          {col.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Panel - Preview & Saved Reports */}
          <div className="space-y-6">
            {/* Preview */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center">
                    <Eye className="w-4 h-4 mr-2" />
                    Preview
                  </CardTitle>
                  <Button size="sm" variant="outline" onClick={handlePreview} disabled={previewLoading}>
                    {previewLoading ? (
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Eye className="w-4 h-4 mr-2" />
                    )}
                    Generate
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {previewData ? (
                  <div className="space-y-2">
                    <div className="text-xs text-slate-500">
                      Showing {previewData.total_rows || 0} rows
                    </div>
                    <div className="border rounded-lg overflow-hidden">
                      <div className="bg-slate-50 dark:bg-slate-800 p-2 text-xs font-mono max-h-64 overflow-auto">
                        <pre>{JSON.stringify(previewData.data || [], null, 2)}</pre>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 text-center py-8">
                    Configure your report and click "Generate" to see a preview
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Saved Reports */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="w-4 h-4 mr-2" />
                  Saved Reports
                </CardTitle>
              </CardHeader>
              <CardContent>
                {savedReports.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-4">
                    No saved reports yet
                  </p>
                ) : (
                  <div className="space-y-2">
                    {savedReports.slice(0, 5).map(report => (
                      <div
                        key={report.id}
                        className="p-2 border rounded hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <p className="text-sm font-medium">{report.name}</p>
                        <p className="text-xs text-slate-500">{report.frequency}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReportBuilder;
