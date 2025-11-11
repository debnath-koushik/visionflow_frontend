import React, { useState } from 'react'
import './FrameSplitingAndRename.css'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const FrameSplitingAndRename = ({ onBack }) => {
  const [videoFile, setVideoFile] = useState(null);
  const [frameGap, setFrameGap] = useState('1');
  const [isCustomGap, setIsCustomGap] = useState(false);
  const [customFrameGap, setCustomFrameGap] = useState('');
  const [frameName, setFrameName] = useState('');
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

  const handleFrameGapSelectChange = (e) => {
    const value = e.target.value;
    if (value === 'custom') {
      setIsCustomGap(true);
      setFrameGap('');
      setCustomFrameGap('');
    } else {
      // Preset value selected (1, 2, 5, 10) or default
      setIsCustomGap(false);
      setFrameGap(value === 'preset' ? '1' : value);
      setCustomFrameGap('');
    }
    setError(null);
  };

  const handleCustomFrameGapChange = (e) => {
    const value = e.target.value;
    if (value === '' || (parseInt(value) > 0)) {
      setCustomFrameGap(value);
      setFrameGap(value);
      setError(null);
    }
  };

  const handleFrameNameChange = (e) => {
    setFrameName(e.target.value);
    setError(null);
  };

  const handleDownload = () => {
    if (result) {
      const url = window.URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename || 'frames.zip';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!videoFile) {
      alert('Please select a video file');
      return;
    }

    // Determine the actual frame gap value to use
    const actualFrameGap = isCustomGap ? customFrameGap : frameGap;
    
    if (!actualFrameGap || parseInt(actualFrameGap) < 1) {
      setError('Frame gap must be at least 1');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', videoFile);
      formData.append('frame_gap', actualFrameGap);
      if (frameName) {
        formData.append('frame_name', frameName);
      }

      const response = await fetch(`${API_BASE_URL}/api/frame_splitting/`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(errorData.detail || `Error: ${response.status} ${response.statusText}`);
      }

      // Get metadata from response headers BEFORE reading blob
      const totalFrames = response.headers.get('X-Total-Frames');
      const extractedFrames = response.headers.get('X-Extracted-Frames');
      const frameGapUsed = response.headers.get('X-Frame-Gap');
      const fps = response.headers.get('X-FPS');

      // Get the blob from response
      const blob = await response.blob();
      
      // Get filename from Content-Disposition header or use default
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = 'frames.zip';
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?(.+)"?/i);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      setResult({
        blob,
        filename,
        size: blob.size,
        totalFrames: totalFrames ? parseInt(totalFrames) : null,
        extractedFrames: extractedFrames ? parseInt(extractedFrames) : null,
        frameGapUsed: frameGapUsed ? parseInt(frameGapUsed) : null,
        fps: fps ? parseFloat(fps) : null,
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
          <h2 className="page-title">Frame Split & Rename</h2>
          <form onSubmit={handleSubmit} className="zip-form">
            <div className="form-group">
              <label htmlFor="videoFile" className="file-label">
                Select Video File (MP4 format)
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

            <div className="form-group">
              <label htmlFor="frameGapSelect" className="file-label">
                Frame Gap
              </label>
              <select
                id="frameGapSelect"
                value={isCustomGap ? 'custom' : frameGap}
                onChange={handleFrameGapSelectChange}
                className="file-input"
                disabled={loading}
                required
              >
                <option value="preset">Select Frame Gap</option>
                <option value="1">1 (Every frame)</option>
                <option value="2">2 (Every 2nd frame)</option>
                <option value="5">5 (Every 5th frame)</option>
                <option value="10">10 (Every 10th frame)</option>
                <option value="custom">Custom</option>
              </select>
              {isCustomGap && (
                <input
                  type="number"
                  id="customFrameGap"
                  value={customFrameGap}
                  onChange={handleCustomFrameGapChange}
                  className="file-input"
                  placeholder="Enter frame gap"
                  min="1"
                  disabled={loading}
                  required
                  style={{ marginTop: '0.75rem' }}
                />
              )}
              <p className="input-hint">Extract every Nth frame (1 = every frame, 2 = every 2nd frame, etc.)</p>
            </div>

            <div className="form-group">
              <label htmlFor="frameName" className="file-label">
                Frame Name Prefix (Optional)
              </label>
              <input
                type="text"
                id="frameName"
                value={frameName}
                onChange={handleFrameNameChange}
                className="file-input"
                placeholder="e.g., my_frame"
                disabled={loading}
              />
              <p className="input-hint">Enter the name prefix you want to give to the frames</p>
            </div>

            <button 
              type="submit" 
              className="submit-button"
              disabled={loading}
            >
              {loading ? 'Processing...' : 'Split Video into Frames'}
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
                <p><strong>✅ Frames extracted successfully!</strong></p>
                <p>File: {result.filename}</p>
                <p>Size: {formatFileSize(result.size)}</p>
                {result.totalFrames !== null && result.extractedFrames !== null && (
                  <div className="summary-info">
                    <p><strong>Extraction Summary:</strong></p>
                    <p>• Total frames in video: {result.totalFrames}</p>
                    <p>• Extracted frames: {result.extractedFrames}</p>
                    {result.frameGapUsed !== null && (
                      <p>• Frame gap used: {result.frameGapUsed} (every {result.frameGapUsed === 1 ? 'frame' : `${result.frameGapUsed}${result.frameGapUsed === 2 ? 'nd' : result.frameGapUsed === 5 ? 'th' : result.frameGapUsed === 10 ? 'th' : 'th'} frame`})</p>
                    )}
                    {result.fps !== null && result.fps > 0 && (
                      <p>• Video FPS: {result.fps.toFixed(2)}</p>
                    )}
                  </div>
                )}
                <button 
                  onClick={handleDownload}
                  className="download-button"
                >
                  Download Frames ZIP
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default FrameSplitingAndRename

