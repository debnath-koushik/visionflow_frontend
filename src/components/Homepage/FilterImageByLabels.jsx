import React, { useState } from 'react'
import './FilterImageByLabels.css'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const FilterImageByLabels = ({ onBack }) => {
  const [zipFolder1, setZipFolder1] = useState(null);
  const [zipFolder2, setZipFolder2] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleZipFolder1Change = (e) => {
    const file = e.target.files[0];
    if (file && (file.type === 'application/zip' || file.name.endsWith('.zip'))) {
      setZipFolder1(file);
      setError(null);
      setResult(null);
    } else {
      alert('Please select a valid ZIP file');
      e.target.value = '';
    }
  };

  const handleZipFolder2Change = (e) => {
    const file = e.target.files[0];
    if (file && (file.type === 'application/zip' || file.name.endsWith('.zip'))) {
      setZipFolder2(file);
      setError(null);
      setResult(null);
    } else {
      alert('Please select a valid ZIP file');
      e.target.value = '';
    }
  };

  const handleDownload = () => {
    if (result) {
      const url = window.URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename || 'merged_result.zip';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!zipFolder1 || !zipFolder2) {
      alert('Please select both ZIP folders');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file1', zipFolder1);
      formData.append('file2', zipFolder2);

      const response = await fetch(`${API_BASE_URL}/api/filter_image_by_labels/`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(errorData.detail || `Error: ${response.status} ${response.statusText}`);
      }

      // Get summary information from headers BEFORE reading blob
      // (headers are still accessible after blob(), but reading them first is safer)
      const matchedFiles = response.headers.get('X-Matched-Files');
      const extraLabelsRemoved = response.headers.get('X-Extra-Labels-Removed');
      const extraImagesRemoved = response.headers.get('X-Extra-Images-Removed');
      const filesAdded = response.headers.get('X-Files-Added');

      // Debug: Log all headers to check if they're accessible
      console.log('Response headers:', {
        'X-Matched-Files': matchedFiles,
        'X-Extra-Labels-Removed': extraLabelsRemoved,
        'X-Extra-Images-Removed': extraImagesRemoved,
        'X-Files-Added': filesAdded,
      });

      // Get the blob from response
      const blob = await response.blob();
      
      // Get filename from Content-Disposition header or use default
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = 'cleaned_result.zip';
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?(.+)"?/i);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      // Parse header values (handle null/empty strings)
      const parseHeader = (value) => {
        if (value === null || value === undefined || value === '') {
          return null;
        }
        const parsed = parseInt(value, 10);
        return isNaN(parsed) ? null : parsed;
      };

      setResult({
        blob,
        filename,
        size: blob.size,
        summary: {
          matchedFiles: parseHeader(matchedFiles),
          extraLabelsRemoved: parseHeader(extraLabelsRemoved),
          extraImagesRemoved: parseHeader(extraImagesRemoved),
          filesAdded: parseHeader(filesAdded),
        },
      });
    } catch (err) {
      setError(err.message || 'An error occurred while processing the files');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="app">
      {onBack && (
        <button 
          onClick={onBack}
          className="back-button"
        >
          ← Back
        </button>
      )}
      <div className="content-container">
        <div className="form-wrapper">
          <h2 className="page-title">Filter Image By Labels</h2>
          <form onSubmit={handleSubmit} className="zip-form">
            <div className="form-group">
              <label htmlFor="zipFolder1" className="file-label">
                Select Labels ZIP Folder
              </label>
              <input
                type="file"
                id="zipFolder1"
                accept=".zip"
                onChange={handleZipFolder1Change}
                className="file-input"
                disabled={loading}
              />
              {zipFolder1 && (
                <p className="file-name">Selected: {zipFolder1.name}</p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="zipFolder2" className="file-label">
                Select Images ZIP Folder
              </label>
              <input
                type="file"
                id="zipFolder2"
                accept=".zip"
                onChange={handleZipFolder2Change}
                className="file-input"
                disabled={loading}
              />
              {zipFolder2 && (
                <p className="file-name">Selected: {zipFolder2.name}</p>
              )}
            </div>

            <button 
              type="submit" 
              className="submit-button"
              disabled={loading}
            >
              {loading ? 'Processing...' : 'Process'}
            </button>
          </form>

          {loading && (
            <div className="result-container">
              <div className="loading-message">
                <p>Processing your files, please wait...</p>
              </div>
            </div>
          )}

          {error && (
            <div className="result-container">
              <div className="error-message">
                <p><strong>Error:</strong> {error}</p>
              </div>
            </div>
          )}

          {result && !loading && (
            <div className="result-container">
              <div className="success-message">
                <p><strong>✅ Processing completed successfully!</strong></p>
                <p>File: {result.filename}</p>
                <p>Size: {formatFileSize(result.size)}</p>
                {result.summary && (
                  <div className="summary-info">
                    <p><strong>Summary:</strong></p>
                    <p>• Matched files: {result.summary.matchedFiles !== null ? result.summary.matchedFiles : 'N/A'}</p>
                    <p>• Extra labels removed: {result.summary.extraLabelsRemoved !== null ? result.summary.extraLabelsRemoved : 'N/A'}</p>
                    <p>• Extra images removed: {result.summary.extraImagesRemoved !== null ? result.summary.extraImagesRemoved : 'N/A'}</p>
                  </div>
                )}
                <button 
                  onClick={handleDownload}
                  className="download-button"
                >
                  Download Result
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default FilterImageByLabels