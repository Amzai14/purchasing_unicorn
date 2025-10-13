'use client';

import { useState, useRef } from 'react';
import { X, Upload, Download, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export default function CSVImportModal({ 
  isOpen, 
  onClose, 
  onImportComplete,
  className = '' 
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [csvData, setCsvData] = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [sendInvitations, setSendInvitations] = useState(true);
  const fileInputRef = useRef(null);

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      toast.error('Please select a CSV file');
      return;
    }

    setIsUploading(true);
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const csvText = e.target.result;
        const parsedData = parseCSV(csvText);
        setCsvData(parsedData);
        setPreviewData(parsedData.slice(0, 5)); // Show first 5 rows for preview
        setIsUploading(false);
      } catch (error) {
        console.error('Error parsing CSV:', error);
        toast.error('Error parsing CSV file');
        setIsUploading(false);
      }
    };
    
    reader.onerror = () => {
      toast.error('Error reading file');
      setIsUploading(false);
    };
    
    reader.readAsText(file);
  };

  const mapCSVHeaderToField = (header) => {
    const headerMap = {
      'First Name': 'firstName',
      'Last Name': 'lastName',
      'Email': 'email',
      'Job Title': 'jobTitle',
      'Department': 'department',
      'Phone': 'phone',
      'Mobile Phone': 'mobilePhone',
      'Office Location': 'officeLocation',
      'Role': 'organizationRole',
      'Can Create Collections': 'canCreateCollections',
      'Can Share Collections': 'canShareCollections',
      'Can Invite Users': 'canInviteUsers',
      'Can Manage Feeds': 'canManageFeeds',
      'Email Notifications': 'emailNotifications',
      'Notification Frequency': 'notificationFrequency',
      'Language': 'languagePreference',
      'Timezone': 'timezone'
    };
    
    return headerMap[header] || header.toLowerCase().replace(/\s+/g, '');
  };

  const parseCSV = (csvText) => {
    const lines = csvText.split('\n').filter(line => line.trim());
    if (lines.length < 2) {
      throw new Error('CSV file must have at least a header row and one data row');
    }

    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const data = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
      if (values.length !== headers.length) {
        throw new Error(`Row ${i + 1} has ${values.length} columns, expected ${headers.length}`);
      }

      const row = {};
      headers.forEach((header, index) => {
        // Map CSV headers to API field names
        const fieldName = mapCSVHeaderToField(header);
        row[fieldName] = values[index];
      });
      data.push(row);
    }

    return data;
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await fetch('/api/admin/organization/users/import/template');
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'users-import-template.csv';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        toast.success('Template downloaded successfully');
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to download template');
      }
    } catch (error) {
      console.error('Error downloading template:', error);
      toast.error('Error downloading template');
    }
  };

  const handleImport = async () => {
    if (!csvData || csvData.length === 0) {
      toast.error('No data to import');
      return;
    }

    try {
      setIsLoading(true);
      
      const response = await fetch('/api/admin/organization/users/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          users: csvData,
          sendInvitations
        }),
      });

      if (response.ok) {
        const result = await response.json();
        toast.success(result.message);
        onImportComplete();
        handleClose();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to import users');
      }
    } catch (error) {
      console.error('Error importing users:', error);
      toast.error('Error importing users');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setCsvData(null);
    setPreviewData(null);
    setSendInvitations(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className={cn("bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto", className)}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Import Users from CSV</h2>
            <p className="text-sm text-gray-600 mt-1">
              Import multiple users at once using a CSV file
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={handleClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Template Download */}
          <div className="border rounded-lg p-4">
            <div className="flex items-center gap-3 mb-2">
              <Download className="h-5 w-5 text-blue-600" />
              <h3 className="font-medium text-gray-900">Download Template</h3>
            </div>
            <p className="text-sm text-gray-600 mb-3">
              Download our CSV template to ensure proper formatting
            </p>
            <Button variant="outline" onClick={handleDownloadTemplate}>
              <Download className="h-4 w-4 mr-2" />
              Download Template
            </Button>
          </div>

          {/* File Upload */}
          <div className="border rounded-lg p-4">
            <div className="flex items-center gap-3 mb-2">
              <Upload className="h-5 w-5 text-green-600" />
              <h3 className="font-medium text-gray-900">Upload CSV File</h3>
            </div>
            <p className="text-sm text-gray-600 mb-3">
              Select a CSV file with user data to import
            </p>
            
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                className="hidden"
                id="csv-file-input"
              />
              <Label htmlFor="csv-file-input">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 cursor-pointer">
                  {isUploading ? (
                    <div className="space-y-2">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                      <p className="text-sm text-gray-600">Processing file...</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Upload className="h-8 w-8 text-gray-400 mx-auto" />
                      <p className="text-sm text-gray-600">
                        Click to select CSV file or drag and drop
                      </p>
                      <p className="text-xs text-gray-500">
                        CSV files only, max 10MB
                      </p>
                    </div>
                  )}
                </div>
              </Label>
            </div>
          </div>

          {/* Preview */}
          {previewData && (
            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-3 mb-3">
                <FileText className="h-5 w-5 text-purple-600" />
                <h3 className="font-medium text-gray-900">Preview</h3>
                <Badge variant="outline">
                  {csvData.length} user{csvData.length !== 1 ? 's' : ''} to import
                </Badge>
              </div>
              
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">First Name</th>
                      <th className="text-left p-2">Last Name</th>
                      <th className="text-left p-2">Email</th>
                      <th className="text-left p-2">Job Title</th>
                      <th className="text-left p-2">Department</th>
                      <th className="text-left p-2">Role</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.map((row, index) => (
                      <tr key={index} className="border-b">
                        <td className="p-2">{row.firstName || ''}</td>
                        <td className="p-2">{row.lastName || ''}</td>
                        <td className="p-2">{row.email || ''}</td>
                        <td className="p-2">{row.jobTitle || ''}</td>
                        <td className="p-2">{row.department || ''}</td>
                        <td className="p-2">{row.organizationRole || 'member'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {csvData.length > 5 && (
                <p className="text-xs text-gray-500 mt-2">
                  Showing first 5 rows of {csvData.length} total rows
                </p>
              )}
            </div>
          )}

          {/* Options */}
          {csvData && (
            <div className="border rounded-lg p-4">
              <h3 className="font-medium text-gray-900 mb-3">Import Options</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="sendInvitations"
                    checked={sendInvitations}
                    onCheckedChange={setSendInvitations}
                  />
                  <Label htmlFor="sendInvitations" className="text-sm">
                    Send invitation emails to new users
                  </Label>
                </div>
              </div>
            </div>
          )}

          {/* Validation Errors */}
          {csvData && csvData.length > 0 && (
            <div className="border rounded-lg p-4">
              <div className="flex items-center gap-3 mb-3">
                <AlertCircle className="h-5 w-5 text-yellow-600" />
                <h3 className="font-medium text-gray-900">Validation</h3>
              </div>
              
              <div className="space-y-2">
                {csvData.map((row, index) => {
                  const errors = [];
                  if (!row.email) errors.push('Email is required');
                  if (!row.firstName) errors.push('First name is required');
                  if (!row.lastName) errors.push('Last name is required');
                  
                  if (errors.length > 0) {
                    return (
                      <div key={index} className="text-sm text-red-600">
                        Row {index + 1}: {errors.join(', ')}
                      </div>
                    );
                  }
                  return null;
                })}
              </div>
              
              {csvData.every(row => row.email && row.firstName && row.lastName) && (
                <div className="flex items-center gap-2 text-sm text-green-600">
                  <CheckCircle className="h-4 w-4" />
                  All rows are valid and ready to import
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t">
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button 
            onClick={handleImport}
            disabled={isLoading || !csvData || csvData.length === 0}
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Importing...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Import {csvData ? csvData.length : 0} Users
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
