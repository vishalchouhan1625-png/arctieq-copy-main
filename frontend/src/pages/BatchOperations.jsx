import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';
import { ArrowLeft, Upload, Download, FileSpreadsheet, AlertCircle, CheckCircle, XCircle, RefreshCw, FileText } from 'lucide-react';
import BulkImport from '../components/BulkImport';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function BatchOperations() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('import');

  // Import state
  const [importFile, setImportFile] = useState(null);
  const [importLoading, setImportLoading] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [importError, setImportError] = useState(null);

  // Export state
  const [exportFormat, setExportFormat] = useState('excel');
  const [exportDataType, setExportDataType] = useState('all');
  const [exportLoading, setExportLoading] = useState(false);
  const [exportError, setExportError] = useState(null);

  // Template download state
  const [templateLoading, setTemplateLoading] = useState(false);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      const validTypes = ['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
      if (!validTypes.includes(file.type) && !file.name.endsWith('.csv') && !file.name.endsWith('.xlsx')) {
        setImportError('Invalid file type. Please upload a CSV or Excel file.');
        return;
      }
      setImportFile(file);
      setImportError(null);
      setImportResult(null);
    }
  };

  const handleImport = async () => {
    if (!importFile) {
      setImportError('Please select a file to import');
      return;
    }

    setImportLoading(true);
    setImportError(null);
    setImportResult(null);

    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('file', importFile);

      const response = await fetch(`${API_BASE_URL}/api/batch/import`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (response.ok) {
        setImportResult(data);
        setImportFile(null);
        // Reset file input
        document.getElementById('file-input').value = '';
      } else {
        setImportError(data.error || 'Failed to import file');
      }
    } catch (err) {
      console.error('Import error:', err);
      setImportError('Failed to connect to server. Please try again.');
    } finally {
      setImportLoading(false);
    }
  };

  const handleExport = async () => {
    setExportLoading(true);
    setExportError(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/batch/export`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          format: exportFormat,
          data_type: exportDataType
        })
      });

      if (response.ok) {
        // Get filename from Content-Disposition header if available
        const contentDisposition = response.headers.get('Content-Disposition');
        let filename = 'arciteq_export';

        if (contentDisposition) {
          const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
          if (filenameMatch) {
            filename = filenameMatch[1];
          }
        } else {
          filename = `arciteq_export_${new Date().toISOString().split('T')[0]}.${exportFormat === 'excel' ? 'xlsx' : 'csv'}`;
        }

        // Download the file
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        const errorData = await response.json();
        setExportError(errorData.error || 'Failed to export data');
      }
    } catch (err) {
      console.error('Export error:', err);
      setExportError('Failed to connect to server. Please try again.');
    } finally {
      setExportLoading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    setTemplateLoading(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/batch/template`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'arciteq_import_template.xlsx';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Failed to download template');
      }
    } catch (err) {
      console.error('Template download error:', err);
      alert('Failed to download template');
    } finally {
      setTemplateLoading(false);
    }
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
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Batch Operations</h2>
              <p className="text-slate-600 dark:text-slate-400 mt-1">
                Import and export project data in bulk
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex space-x-2 border-b border-slate-200 dark:border-slate-700">
          <button
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === 'import'
                ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
            onClick={() => setActiveTab('import')}
          >
            <Upload className="w-4 h-4 inline mr-2" />
            Import
          </button>
          <button
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === 'export'
                ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
            onClick={() => setActiveTab('export')}
          >
            <Download className="w-4 h-4 inline mr-2" />
            Export
          </button>
          <button
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === 'bulk'
                ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
            onClick={() => setActiveTab('bulk')}
          >
            <FileSpreadsheet className="w-4 h-4 inline mr-2" />
            Bulk Import
          </button>
        </div>

        {/* Import Tab */}
        {activeTab === 'import' && (
          <div className="space-y-6">
            {/* Import Instructions */}
            <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200">
              <CardHeader>
                <CardTitle className="text-base">Import Instructions</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                  <li className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 text-blue-600" />
                    <span>Download the import template to see the required format</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 text-blue-600" />
                    <span>Supported formats: CSV and Excel (.xlsx)</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 text-blue-600" />
                    <span>Maximum file size: 10 MB</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 text-blue-600" />
                    <span>All required fields must be filled in</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            {/* Import Form */}
            <Card>
              <CardHeader>
                <CardTitle>Import Project Data</CardTitle>
                <CardDescription>
                  Upload a CSV or Excel file to import multiple projects at once
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="file-input">Select File</Label>
                  <div className="flex items-center space-x-2">
                    <Input
                      id="file-input"
                      type="file"
                      accept=".csv,.xlsx"
                      onChange={handleFileSelect}
                      disabled={importLoading}
                    />
                    <Button
                      variant="outline"
                      onClick={handleDownloadTemplate}
                      disabled={templateLoading}
                    >
                      {templateLoading ? (
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <FileSpreadsheet className="w-4 h-4 mr-2" />
                      )}
                      Template
                    </Button>
                  </div>
                  {importFile && (
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Selected: {importFile.name} ({(importFile.size / 1024).toFixed(2)} KB)
                    </p>
                  )}
                </div>

                <Button
                  onClick={handleImport}
                  disabled={!importFile || importLoading}
                  className="w-full"
                >
                  {importLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Import File
                    </>
                  )}
                </Button>

                {/* Import Error */}
                {importError && (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-3 flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5" />
                    <p className="text-sm text-red-600 dark:text-red-400">{importError}</p>
                  </div>
                )}

                {/* Import Success */}
                {importResult && (
                  <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md p-4 space-y-3">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                      <p className="text-sm font-medium text-green-800 dark:text-green-200">
                        Import completed successfully!
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-slate-600 dark:text-slate-400">Total Records</p>
                        <p className="text-lg font-semibold text-slate-900 dark:text-white">
                          {importResult.total || 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-600 dark:text-slate-400">Successful</p>
                        <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                          {importResult.successful || 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-600 dark:text-slate-400">Failed</p>
                        <p className="text-lg font-semibold text-red-600 dark:text-red-400">
                          {importResult.failed || 0}
                        </p>
                      </div>
                    </div>
                    {importResult.errors && importResult.errors.length > 0 && (
                      <div className="pt-2 border-t border-green-200 dark:border-green-800">
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                          Errors:
                        </p>
                        <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1 max-h-32 overflow-y-auto">
                          {importResult.errors.map((error, idx) => (
                            <li key={idx}>Row {error.row}: {error.message}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Export Tab */}
        {activeTab === 'export' && (
          <div className="space-y-6">
            {/* Export Form */}
            <Card>
              <CardHeader>
                <CardTitle>Export Project Data</CardTitle>
                <CardDescription>
                  Download project data in various formats
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="export-format">Export Format</Label>
                    <Select value={exportFormat} onValueChange={setExportFormat}>
                      <SelectTrigger id="export-format">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="excel">Excel (.xlsx)</SelectItem>
                        <SelectItem value="csv">CSV</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="export-type">Data Type</Label>
                    <Select value={exportDataType} onValueChange={setExportDataType}>
                      <SelectTrigger id="export-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Projects</SelectItem>
                        <SelectItem value="recent">Recent (Last 30 days)</SelectItem>
                        <SelectItem value="analyzed">Analyzed Only</SelectItem>
                        <SelectItem value="pending">Pending Analysis</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button
                  onClick={handleExport}
                  disabled={exportLoading}
                  className="w-full"
                >
                  {exportLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Exporting...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 mr-2" />
                      Export Data
                    </>
                  )}
                </Button>

                {/* Export Error */}
                {exportError && (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-3 flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5" />
                    <p className="text-sm text-red-600 dark:text-red-400">{exportError}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Export Info */}
            <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200">
              <CardHeader>
                <CardTitle className="text-base">Export Details</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                  <li className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 text-blue-600" />
                    <span>Excel format includes formatted sheets with formulas and charts</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 text-blue-600" />
                    <span>CSV format is optimized for import into other systems</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 text-blue-600" />
                    <span>Exports include all project details, EFS scores, and analysis results</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 text-blue-600" />
                    <span>Large exports may take a few moments to generate</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Bulk Import Tab - Session 25 */}
        {activeTab === 'bulk' && (
          <div className="space-y-6">
            <BulkImport />
          </div>
        )}
      </div>
    </div>
  );
}

export default BatchOperations;
