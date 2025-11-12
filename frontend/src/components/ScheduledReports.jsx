/**
 * Scheduled Reports Management Component
 *
 * Provides interface for creating, viewing, and managing scheduled reports:
 * - View all scheduled reports
 * - Create new scheduled reports
 * - Edit existing schedules
 * - Enable/disable schedules
 * - Delete schedules
 *
 * Session: 9
 * Author: Arciteq Team
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import {
  Loader2,
  AlertCircle,
  Plus,
  Calendar,
  Clock,
  Mail,
  FileText,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Download
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const ScheduledReports = () => {
  // State for schedules list
  const [schedules, setSchedules] = useState([]);
  const [schedulesLoading, setSchedulesLoading] = useState(false);
  const [schedulesError, setSchedulesError] = useState(null);

  // State for create/edit form
  const [formMode, setFormMode] = useState('create'); // 'create' or 'edit'
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    frequency: 'weekly',
    day: '',
    time: '09:00',
    recipients: '',
    metrics: [],
    format: 'pdf',
    filters: {}
  });

  // Available metrics
  const availableMetrics = [
    { value: 'total_projects', label: 'Total Projects' },
    { value: 'total_funding', label: 'Total Funding' },
    { value: 'total_units', label: 'Total Units' },
    { value: 'avg_equity_score', label: 'Average Equity Score' },
    { value: 'funding_by_state', label: 'Funding by State' },
    { value: 'developer_distribution', label: 'Developer Distribution' },
    { value: 'bias_analysis', label: 'Bias Analysis' },
    { value: 'cve_rankings', label: 'CVE Rankings' }
  ];

  // Frequency options
  const frequencyOptions = [
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' }
  ];

  // Days of week for weekly reports
  const daysOfWeek = [
    { value: 'Monday', label: 'Monday' },
    { value: 'Tuesday', label: 'Tuesday' },
    { value: 'Wednesday', label: 'Wednesday' },
    { value: 'Thursday', label: 'Thursday' },
    { value: 'Friday', label: 'Friday' },
    { value: 'Saturday', label: 'Saturday' },
    { value: 'Sunday', label: 'Sunday' }
  ];

  // Format options
  const formatOptions = [
    { value: 'pdf', label: 'PDF' },
    { value: 'excel', label: 'Excel' },
    { value: 'csv', label: 'CSV' }
  ];

  // Fetch scheduled reports on mount
  useEffect(() => {
    fetchSchedules();
  }, []);

  const fetchSchedules = async () => {
    setSchedulesLoading(true);
    setSchedulesError(null);

    try {
      // Get auth token from localStorage
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_BASE_URL}/api/reports/schedules`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      setSchedules(data.schedules || []);
    } catch (err) {
      setSchedulesError(err.message);
      console.error('Error fetching schedules:', err);
    } finally {
      setSchedulesLoading(false);
    }
  };

  const handleCreateSchedule = async () => {
    try {
      const token = localStorage.getItem('token');

      // Convert recipients string to array
      const recipientsArray = formData.recipients.split(',').map(r => r.trim()).filter(r => r);

      const payload = {
        name: formData.name,
        frequency: formData.frequency,
        day: formData.day || undefined,
        time: formData.time,
        recipients: recipientsArray,
        metrics: formData.metrics,
        format: formData.format,
        filters: formData.filters
      };

      const response = await fetch(`${API_BASE_URL}/api/reports/schedules`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();

      // Refresh schedules list
      fetchSchedules();

      // Reset form
      resetForm();

      alert('Scheduled report created successfully!');
    } catch (err) {
      alert(`Error creating schedule: ${err.message}`);
      console.error('Error creating schedule:', err);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      frequency: 'weekly',
      day: '',
      time: '09:00',
      recipients: '',
      metrics: [],
      format: 'pdf',
      filters: {}
    });
    setFormMode('create');
    setEditingId(null);
  };

  const handleEditSchedule = (schedule) => {
    setFormMode('edit');
    setEditingId(schedule.id);
    setFormData({
      name: schedule.name,
      frequency: schedule.frequency,
      day: schedule.day || '',
      time: schedule.time || '09:00',
      recipients: Array.isArray(schedule.recipients) ? schedule.recipients.join(', ') : '',
      metrics: schedule.metrics || [],
      format: schedule.format || 'pdf',
      filters: schedule.filters || {}
    });
  };

  const handleDeleteSchedule = async (scheduleId) => {
    if (!confirm('Are you sure you want to delete this scheduled report?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_BASE_URL}/api/reports/schedules/${scheduleId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      // Refresh schedules list
      fetchSchedules();
      alert('Schedule deleted successfully!');
    } catch (err) {
      alert(`Error deleting schedule: ${err.message}`);
      console.error('Error deleting schedule:', err);
    }
  };

  const toggleMetric = (metricValue) => {
    setFormData(prev => {
      const metrics = prev.metrics.includes(metricValue)
        ? prev.metrics.filter(m => m !== metricValue)
        : [...prev.metrics, metricValue];
      return { ...prev, metrics };
    });
  };

  const getFrequencyBadgeColor = (frequency) => {
    switch (frequency) {
      case 'daily': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'weekly': return 'bg-green-100 text-green-800 border-green-300';
      case 'monthly': return 'bg-purple-100 text-purple-800 border-purple-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getFormatBadgeColor = (format) => {
    switch (format) {
      case 'pdf': return 'bg-red-100 text-red-800 border-red-300';
      case 'excel': return 'bg-green-100 text-green-800 border-green-300';
      case 'csv': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Scheduled Reports</h2>
          <p className="text-gray-600 mt-1">Manage automated report generation and delivery</p>
        </div>
        <Button
          onClick={() => setFormMode('create')}
          className="flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>New Schedule</span>
        </Button>
      </div>

      <Tabs defaultValue="schedules">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="schedules">All Schedules</TabsTrigger>
          <TabsTrigger value="create">
            {formMode === 'create' ? 'Create New' : 'Edit Schedule'}
          </TabsTrigger>
        </TabsList>

        {/* Schedules List Tab */}
        <TabsContent value="schedules">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Active Schedules</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchSchedules}
                  disabled={schedulesLoading}
                >
                  {schedulesLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    'Refresh'
                  )}
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {schedulesLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                  <span className="ml-3 text-gray-600">Loading schedules...</span>
                </div>
              ) : schedulesError ? (
                <div className="flex items-center justify-center py-12 text-red-600">
                  <AlertCircle className="w-6 h-6 mr-2" />
                  <span>Error loading schedules: {schedulesError}</span>
                </div>
              ) : schedules.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No scheduled reports yet</p>
                  <p className="text-sm mt-2">Create your first scheduled report to get started</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {schedules.map((schedule) => (
                    <Card key={schedule.id} className="border-l-4 border-l-blue-500">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="text-lg font-semibold">{schedule.name}</h3>
                              <Badge className={getFrequencyBadgeColor(schedule.frequency)}>
                                {schedule.frequency}
                              </Badge>
                              <Badge className={getFormatBadgeColor(schedule.format)}>
                                {schedule.format.toUpperCase()}
                              </Badge>
                              {schedule.active ? (
                                <Badge className="bg-green-100 text-green-800 border-green-300">
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Active
                                </Badge>
                              ) : (
                                <Badge className="bg-gray-100 text-gray-800 border-gray-300">
                                  <XCircle className="w-3 h-3 mr-1" />
                                  Inactive
                                </Badge>
                              )}
                            </div>

                            <div className="grid grid-cols-2 gap-4 mt-3">
                              <div className="flex items-center text-sm text-gray-600">
                                <Calendar className="w-4 h-4 mr-2" />
                                <span>
                                  {schedule.frequency === 'weekly' && `Every ${schedule.day}`}
                                  {schedule.frequency === 'monthly' && `Day ${schedule.day} of month`}
                                  {schedule.frequency === 'daily' && 'Every day'}
                                </span>
                              </div>
                              <div className="flex items-center text-sm text-gray-600">
                                <Clock className="w-4 h-4 mr-2" />
                                <span>{schedule.time}</span>
                              </div>
                              <div className="flex items-center text-sm text-gray-600">
                                <Mail className="w-4 h-4 mr-2" />
                                <span>{schedule.recipients.length} recipient(s)</span>
                              </div>
                              <div className="flex items-center text-sm text-gray-600">
                                <FileText className="w-4 h-4 mr-2" />
                                <span>{schedule.metrics.length} metric(s)</span>
                              </div>
                            </div>

                            {schedule.next_run && (
                              <div className="mt-3 text-sm text-gray-500">
                                Next run: <span className="font-medium">{schedule.next_run}</span>
                              </div>
                            )}

                            <div className="mt-3">
                              <span className="text-sm font-medium text-gray-700">Recipients:</span>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {schedule.recipients.map((email, idx) => (
                                  <Badge key={idx} variant="outline" className="text-xs">
                                    {email}
                                  </Badge>
                                ))}
                              </div>
                            </div>

                            <div className="mt-3">
                              <span className="text-sm font-medium text-gray-700">Metrics:</span>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {schedule.metrics.map((metric, idx) => (
                                  <Badge key={idx} variant="outline" className="text-xs">
                                    {availableMetrics.find(m => m.value === metric)?.label || metric}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="flex space-x-2 ml-4">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditSchedule(schedule)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDeleteSchedule(schedule.id)}
                              className="text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Create/Edit Form Tab */}
        <TabsContent value="create">
          <Card>
            <CardHeader>
              <CardTitle>
                {formMode === 'create' ? 'Create New Schedule' : 'Edit Schedule'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Report Name */}
                <div>
                  <label className="block text-sm font-medium mb-2">Report Name *</label>
                  <Input
                    type="text"
                    placeholder="e.g., Weekly Project Summary"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                {/* Frequency */}
                <div>
                  <label className="block text-sm font-medium mb-2">Frequency *</label>
                  <Select
                    value={formData.frequency}
                    onValueChange={(value) => setFormData({ ...formData, frequency: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {frequencyOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Day Selection (conditional) */}
                {formData.frequency === 'weekly' && (
                  <div>
                    <label className="block text-sm font-medium mb-2">Day of Week *</label>
                    <Select
                      value={formData.day}
                      onValueChange={(value) => setFormData({ ...formData, day: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a day" />
                      </SelectTrigger>
                      <SelectContent>
                        {daysOfWeek.map((day) => (
                          <SelectItem key={day.value} value={day.value}>
                            {day.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {formData.frequency === 'monthly' && (
                  <div>
                    <label className="block text-sm font-medium mb-2">Day of Month *</label>
                    <Input
                      type="number"
                      min="1"
                      max="31"
                      placeholder="1-31"
                      value={formData.day}
                      onChange={(e) => setFormData({ ...formData, day: e.target.value })}
                    />
                  </div>
                )}

                {/* Time */}
                <div>
                  <label className="block text-sm font-medium mb-2">Time *</label>
                  <Input
                    type="time"
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                  />
                </div>

                {/* Recipients */}
                <div>
                  <label className="block text-sm font-medium mb-2">Recipients * (comma-separated)</label>
                  <Input
                    type="text"
                    placeholder="email1@example.com, email2@example.com"
                    value={formData.recipients}
                    onChange={(e) => setFormData({ ...formData, recipients: e.target.value })}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Enter multiple email addresses separated by commas
                  </p>
                </div>

                {/* Format */}
                <div>
                  <label className="block text-sm font-medium mb-2">Report Format *</label>
                  <Select
                    value={formData.format}
                    onValueChange={(value) => setFormData({ ...formData, format: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {formatOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Metrics */}
                <div>
                  <label className="block text-sm font-medium mb-2">Metrics to Include *</label>
                  <div className="grid grid-cols-2 gap-3">
                    {availableMetrics.map((metric) => (
                      <div
                        key={metric.value}
                        className={`p-3 border rounded cursor-pointer transition-colors ${
                          formData.metrics.includes(metric.value)
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => toggleMetric(metric.value)}
                      >
                        <div className="flex items-center">
                          <input
                            type="checkbox"
                            checked={formData.metrics.includes(metric.value)}
                            onChange={() => {}}
                            className="mr-2"
                          />
                          <span className="text-sm">{metric.label}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Select at least one metric to include in the report
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-3 pt-4">
                  <Button
                    onClick={handleCreateSchedule}
                    disabled={
                      !formData.name ||
                      !formData.frequency ||
                      formData.metrics.length === 0 ||
                      !formData.recipients
                    }
                    className="flex-1"
                  >
                    {formMode === 'create' ? 'Create Schedule' : 'Update Schedule'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={resetForm}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ScheduledReports;
