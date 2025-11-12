import React, { useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useOrganization } from '../contexts/OrganizationContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Upload, Download, FileText, AlertCircle, CheckCircle, X, Loader2 } from 'lucide-react';

const BulkImport = () => {
  const { token } = useAuth();
  const { organizations, currentOrganization } = useOrganization();

  const [selectedOrg, setSelectedOrg] = useState(currentOrganization?.id || null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [error, setError] = useState(null);

  const fileInputRef = useRef(null);

  // Handle file selection
  const handleFileSelect = (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // Validate file type
    const allowedTypes = ['.csv', '.xlsx', '.xls'];
    const fileExt = selectedFile.name.substring(selectedFile.name.lastIndexOf('.')).toLowerCase();

    if (!allowedTypes.includes(fileExt)) {
      setError(`Invalid file type. Please upload ${allowedTypes.join(', ')} files.`);
      return;
    }

    // Validate file size (10 MB)
    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('File too large. Maximum size is 10 MB.');
      return;
    }

    setFile(selectedFile);
    setError(null);
    setPreview(null);
    setImportResult(null);
  };

  // Handle drag and drop
  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      // Simulate file input change
      const fakeEvent = { target: { files: [droppedFile] } };
      handleFileSelect(fakeEvent);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  // Download template
  const downloadTemplate = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/import/template', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to download template');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'arciteq_import_template.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError('Failed to download template: ' + err.message);
    }
  };

  // Preview file
  const previewFile = async () => {
    if (!file) {
      setError('Please select a file');
      return;
    }

    try {
      setError(null);
      setImporting(true);

      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('http://localhost:8000/api/import/preview', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Preview failed');
      }

      setPreview(data);
    } catch (err) {
      setError('Preview failed: ' + err.message);
    } finally {
      setImporting(false);
    }
  };

  // Execute import
  const executeImport = async () => {
    if (!file) {
      setError('Please select a file');
      return;
    }

    if (!selectedOrg) {
      setError('Please select an organization');
      return;
    }

    if (preview && !preview.is_valid) {
      setError('Please fix validation errors before importing');
      return;
    }

    try {
      setError(null);
      setImporting(true);

      const formData = new FormData();
      formData.append('file', file);
      formData.append('organization_id', selectedOrg);
      formData.append('skip_duplicates', 'true');

      const response = await fetch('http://localhost:8000/api/import/execute', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Import failed');
      }

      setImportResult(data);
      setFile(null);
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setError('Import failed: ' + err.message);
    } finally {
      setImporting(false);
    }
  };

  // Reset state
  const reset = () => {
    setFile(null);
    setPreview(null);
    setImportResult(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-blue-600" />
            Bulk Project Import
          </CardTitle>
          <CardDescription>
            Import multiple projects from CSV or Excel files. Download the template to see the required format.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Download Template Button */}
          <Button
            onClick={downloadTemplate}
            variant="outline"
            className="w-full sm:w-auto"
          >
            <Download className="h-4 w-4 mr-2" />
            Download CSV Template
          </Button>

          {/* Organization Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Target Organization</label>
            <Select value={selectedOrg?.toString()} onValueChange={(val) => setSelectedOrg(parseInt(val))}>
              <SelectTrigger>
                <SelectValue placeholder="Select organization" />
              </SelectTrigger>
              <SelectContent>
                {organizations.map((org) => (
                  <SelectItem key={org.id} value={org.id.toString()}>
                    {org.name} ({org.user_role})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* File Upload Area */}
          <div
            className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-8 text-center hover:border-blue-500 dark:hover:border-blue-400 transition-colors cursor-pointer"
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileSelect}
              className="hidden"
            />
            {file ? (
              <div className="flex items-center justify-center gap-2 text-slate-700 dark:text-slate-300">
                <FileText className="h-8 w-8 text-blue-600" />
                <div className="text-left">
                  <p className="font-medium">{file.name}</p>
                  <p className="text-sm text-slate-500">{(file.size / 1024).toFixed(2)} KB</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    reset();
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div>
                <Upload className="h-12 w-12 mx-auto text-slate-400 mb-4" />
                <p className="text-slate-700 dark:text-slate-300 font-medium mb-1">
                  Click to upload or drag and drop
                </p>
                <p className="text-sm text-slate-500">
                  CSV, XLSX, or XLS (max 10 MB)
                </p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              onClick={previewFile}
              disabled={!file || importing}
              variant="outline"
              className="flex-1"
            >
              {importing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Previewing...
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4 mr-2" />
                  Preview
                </>
              )}
            </Button>
            <Button
              onClick={executeImport}
              disabled={!file || importing || !selectedOrg || (preview && !preview.is_valid)}
              className="flex-1"
            >
              {importing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Import Projects
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Preview Results */}
      {preview && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {preview.is_valid ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-600" />
              )}
              Preview Results
            </CardTitle>
            <CardDescription>
              {preview.is_valid
                ? `File is valid. ${preview.total_rows} rows ready to import.`
                : 'File has validation errors. Please fix them before importing.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Errors */}
            {preview.errors && preview.errors.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium text-red-600">Errors:</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-red-700 dark:text-red-400">
                  {preview.errors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Warnings */}
            {preview.warnings && preview.warnings.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium text-yellow-600">Warnings:</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-yellow-700 dark:text-yellow-400">
                  {preview.warnings.map((warn, idx) => (
                    <li key={idx}>{warn}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Preview Data Table */}
            {preview.preview_data && preview.preview_data.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium">Preview (first {preview.preview_rows} rows):</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm border dark:border-slate-700">
                    <thead className="bg-slate-100 dark:bg-slate-800">
                      <tr>
                        {preview.columns.map((col, idx) => (
                          <th key={idx} className="px-3 py-2 text-left font-medium border-b dark:border-slate-700">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.preview_data.map((row, rowIdx) => (
                        <tr key={rowIdx} className="border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          {preview.columns.map((col, colIdx) => (
                            <td key={colIdx} className="px-3 py-2">
                              {row[col]?.toString() || '-'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Import Result */}
      {importResult && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Import Complete
            </CardTitle>
            <CardDescription>
              {importResult.message}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <p className="text-sm text-slate-500">Total Rows</p>
                <p className="text-2xl font-bold">{importResult.stats.total_rows}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-slate-500">Imported</p>
                <p className="text-2xl font-bold text-green-600">{importResult.stats.imported}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-slate-500">Skipped</p>
                <p className="text-2xl font-bold text-yellow-600">{importResult.stats.skipped}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-slate-500">Errors</p>
                <p className="text-2xl font-bold text-red-600">{importResult.stats.errors}</p>
              </div>
            </div>

            {/* Progress Bar */}
            <Progress
              value={(importResult.stats.imported / importResult.stats.total_rows) * 100}
              className="h-2"
            />

            {/* Error Details */}
            {importResult.stats.error_details && importResult.stats.error_details.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium text-red-600">Error Details:</h4>
                <div className="max-h-40 overflow-y-auto space-y-1 text-sm text-red-700 dark:text-red-400">
                  {importResult.stats.error_details.map((err, idx) => (
                    <p key={idx}>{err}</p>
                  ))}
                </div>
              </div>
            )}

            <Button onClick={reset} variant="outline" className="w-full">
              Import Another File
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default BulkImport;
