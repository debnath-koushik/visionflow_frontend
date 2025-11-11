import React, { useState } from 'react'
import './VideoTrim.css'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const VideoTrim = ({ onBack }) => {
  const [videoFile, setVideoFile] = useState(null);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleVideoFileChange = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('video/')) {
      setVideoFile(file);
      setError(null);
      setResult(null);
    } else {
      alert('Please select a valid video file');
      e.target.value = '';
    }
  };

  const handleStartTimeChange = (e) => {
    setStartTime(e.target.value);
    setError(null);
  };

  const handleEndTimeChange = (e) => {
    setEndTime(e.target.value);
    setError(null);
  };

  const handleDownload = () => {
    if (result) {
      const url = window.URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename || 'trimmed_video.mp4';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    }
  };

  const formatTime = (seconds) => {
    if (!seconds) return '0:00';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!videoFile) {
      alert('Please select a video file');
      return;
    }

    if (!startTime || !endTime) {
      setError('Please enter both start time and end time');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', videoFile);
      formData.append('start_time', startTime);
      formData.append('end_time', endTime);

      const response = await fetch(`${API_BASE_URL}/api/video_trim/`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(errorData.detail || `Error: ${response.status} ${response.statusText}`);
      }

      // Get summary information from headers BEFORE reading blob
      const originalDuration = response.headers.get('X-Original-Duration');
      const trimmedDuration = response.headers.get('X-Trimmed-Duration');

      // Get the blob from response
      const blob = await response.blob();
      
      // Get filename from Content-Disposition header or use default
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = 'trimmed_video.mp4';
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
        const parsed = parseFloat(value);
        return isNaN(parsed) ? null : parsed;
      };

      setResult({
        blob,
        filename,
        size: blob.size,
        originalDuration: parseHeader(originalDuration),
        trimmedDuration: parseHeader(trimmedDuration),
      });
    } catch (err) {
      setError(err.message || 'An error occurred while processing the video');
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
          <h2 className="page-title">Video Trim</h2>
          <form onSubmit={handleSubmit} className="zip-form">
            <div className="form-group">
              <label htmlFor="videoFile" className="file-label">
                Select Video File
              </label>
              <input
                type="file"
                id="videoFile"
                accept="video/*"
                onChange={handleVideoFileChange}
                className="file-input"
                disabled={loading}
              />
              {videoFile && (
                <p className="file-name">Selected: {videoFile.name}</p>
              )}
            </div>

            <div className="time-inputs-row">
              <div className="form-group">
                <label htmlFor="startTime" className="file-label">
                  Start Time
                </label>
                <input
                  type="text"
                  id="startTime"
                  value={startTime}
                  onChange={handleStartTimeChange}
                  className="file-input"
                  placeholder="00:00:10 or 10"
                  disabled={loading}
                  required
                />
                <p className="input-hint">Format: seconds (10) or timestamp (00:00:10)</p>
              </div>

              <div className="form-group">
                <label htmlFor="endTime" className="file-label">
                  End Time
                </label>
                <input
                  type="text"
                  id="endTime"
                  value={endTime}
                  onChange={handleEndTimeChange}
                  className="file-input"
                  placeholder="00:00:25 or 25"
                  disabled={loading}
                  required
                />
                <p className="input-hint">Format: seconds (25) or timestamp (00:00:25)</p>
              </div>
            </div>

            <button 
              type="submit" 
              className="submit-button"
              disabled={loading}
            >
              {loading ? 'Processing...' : 'Trim Video'}
            </button>
          </form>

          {loading && (
            <div className="result-container">
              <div className="loading-message">
                <p>Processing your video, please wait...</p>
                <p>This may take a few moments depending on video size.</p>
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
                <p><strong>✅ Video trimmed successfully!</strong></p>
                <p>File: {result.filename}</p>
                <p>Size: {formatFileSize(result.size)}</p>
                {result.originalDuration !== null && result.trimmedDuration !== null && (
                  <div className="summary-info">
                    <p><strong>Video Summary:</strong></p>
                    <p>• Original Duration: {formatTime(result.originalDuration)}</p>
                    <p>• Trimmed Duration: {formatTime(result.trimmedDuration)}</p>
                  </div>
                )}
                <button 
                  onClick={handleDownload}
                  className="download-button"
                >
                  Download Trimmed Video
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default VideoTrim

