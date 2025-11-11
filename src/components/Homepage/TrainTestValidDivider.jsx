import React, { useState } from 'react'
import './TrainTestValidDivider.css'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const TrainTestValidDivider = ({ onBack }) => {
  const [zipFile, setZipFile] = useState(null);
  const [trainRatio, setTrainRatio] = useState(70);
  const [testRatio, setTestRatio] = useState(10);
  const [validRatio, setValidRatio] = useState(20);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [ratioError, setRatioError] = useState('');

  const handleZipFileChange = (e) => {
    const file = e.target.files[0];
    if (file && (file.type === 'application/zip' || file.name.endsWith('.zip'))) {
      setZipFile(file);
      setError(null);
      setResult(null);
    } else {
      alert('Please select a valid ZIP file');
      e.target.value = '';
    }
  };

  const handleTrainRatioChange = (e) => {
    const value = parseInt(e.target.value) || 0;
    setTrainRatio(value);
    validateRatios(value, testRatio, validRatio);
  };

  const handleTestRatioChange = (e) => {
    const value = parseInt(e.target.value) || 0;
    setTestRatio(value);
    validateRatios(trainRatio, value, validRatio);
  };

  const handleValidRatioChange = (e) => {
    const value = parseInt(e.target.value) || 0;
    setValidRatio(value);
    validateRatios(trainRatio, testRatio, value);
  };

  const validateRatios = (train, test, valid) => {
    const total = train + test + valid;
    if (total !== 100) {
      setRatioError(`Total must equal 100%. Current total: ${total}%`);
    } else {
      setRatioError('');
    }
  };

  const handleDownload = () => {
    if (result) {
      const url = window.URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename || 'dataset_split.zip';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!zipFile) {
      alert('Please select a ZIP file');
      return;
    }

    if (trainRatio + testRatio + validRatio !== 100) {
      setError('The sum of train, test, and valid ratios must equal 100%');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', zipFile);
      formData.append('train_ratio', trainRatio);
      formData.append('test_ratio', testRatio);
      formData.append('valid_ratio', validRatio);

      const response = await fetch(`${API_BASE_URL}/api/train_test_valid_split/`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(errorData.detail || `Error: ${response.status} ${response.statusText}`);
      }

      // Get summary information from headers BEFORE reading blob
      const trainCount = response.headers.get('X-Train-Count');
      const validCount = response.headers.get('X-Valid-Count');
      const testCount = response.headers.get('X-Test-Count');
      const totalCount = response.headers.get('X-Total-Count');

      // Get the blob from response
      const blob = await response.blob();
      
      // Get filename from Content-Disposition header or use default
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = 'dataset_split.zip';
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
        trainRatio,
        testRatio,
        validRatio,
        summary: {
          trainCount: parseHeader(trainCount),
          validCount: parseHeader(validCount),
          testCount: parseHeader(testCount),
          totalCount: parseHeader(totalCount),
        },
      });
    } catch (err) {
      setError(err.message || 'An error occurred while processing the file');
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
          <h2 className="page-title">Train Test Valid Split</h2>
          <form onSubmit={handleSubmit} className="zip-form">
            <div className="form-group">
              <label htmlFor="zipFile" className="file-label">
                Select Dataset ZIP File
              </label>
              <input
                type="file"
                id="zipFile"
                accept=".zip"
                onChange={handleZipFileChange}
                className="file-input"
                disabled={loading}
              />
              {zipFile && (
                <p className="file-name">Selected: {zipFile.name}</p>
              )}
            </div>

            <div className="ratios-row">
              <div className="form-group">
                <label htmlFor="trainRatio" className="file-label">
                  Train Ratio (%)
                </label>
                <input
                  type="number"
                  id="trainRatio"
                  min="0"
                  max="100"
                  value={trainRatio}
                  onChange={handleTrainRatioChange}
                  className="file-input"
                  disabled={loading}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="testRatio" className="file-label">
                  Test Ratio (%)
                </label>
                <input
                  type="number"
                  id="testRatio"
                  min="0"
                  max="100"
                  value={testRatio}
                  onChange={handleTestRatioChange}
                  className="file-input"
                  disabled={loading}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="validRatio" className="file-label">
                  Valid Ratio (%)
                </label>
                <input
                  type="number"
                  id="validRatio"
                  min="0"
                  max="100"
                  value={validRatio}
                  onChange={handleValidRatioChange}
                  className="file-input"
                  disabled={loading}
                  required
                />
              </div>
            </div>

            {ratioError && (
              <div className="error-message">
                <p>{ratioError}</p>
              </div>
            )}

            <button 
              type="submit" 
              className="submit-button"
              disabled={loading || ratioError !== ''}
            >
              {loading ? 'Processing...' : 'Process'}
            </button>
          </form>

          {loading && (
            <div className="result-container">
              <div className="loading-message">
                <p>Processing your dataset, please wait...</p>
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
                <div className="summary-info">
                  <p><strong>Split Summary:</strong></p>
                  <p>• Train: {result.trainRatio}% {result.summary?.trainCount !== null && `(${result.summary.trainCount} files)`}</p>
                  <p>• Test: {result.testRatio}% {result.summary?.testCount !== null && `(${result.summary.testCount} files)`}</p>
                  <p>• Valid: {result.validRatio}% {result.summary?.validCount !== null && `(${result.summary.validCount} files)`}</p>
                  {result.summary?.totalCount !== null && (
                    <p>• Total: {result.summary.totalCount} files</p>
                  )}
                </div>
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

export default TrainTestValidDivider