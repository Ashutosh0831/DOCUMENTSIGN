import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Upload, FileText, CheckCircle, Download, X, LogOut, UserPlus, LogIn } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_BASE = '/api';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  
  const [file, setFile] = useState(null);
  const [fileId, setFileId] = useState(null);
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const [signature, setSignature] = useState('');
  const [loading, setLoading] = useState(false);
  const [signedFileId, setSignedFileId] = useState(null);
  const canvasRef = useRef(null);

  // Configure axios with token
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        const formData = new FormData();
        formData.append('username', username);
        formData.append('password', password);
        const response = await axios.post(`${API_BASE}/token`, formData);
        const newToken = response.data.access_token;
        localStorage.setItem('token', newToken);
        setToken(newToken);
      } else {
        await axios.post(`${API_BASE}/register`, { 
          username, 
          password, 
          full_name: fullName 
        });
        alert('Registered successfully! Please login.');
        setIsLogin(true);
      }
    } catch (error) {
      alert('Auth failed: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    reset();
  };

  const handleFileUpload = async (e) => {
    const uploadedFile = e.target.files[0];
    if (!uploadedFile) return;

    setLoading(true);
    const formData = new FormData();
    formData.append('file', uploadedFile);

    try {
      const response = await axios.post(`${API_BASE}/upload`, formData);
      setFileId(response.data.file_id);
      setFile(uploadedFile);
    } catch (error) {
      alert('Upload failed: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleCanvasClick = (e) => {
    if (!fileId || signedFileId) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // PDF coordinate conversion
    const relativeX = (x / rect.width) * 612;
    const relativeY = ((rect.height - y) / rect.height) * 792; 
    
    setCoords({ x: relativeX, y: relativeY, displayX: x, displayY: y });
  };

  const handleSign = async () => {
    if (!fileId || !signature) return;

    setLoading(true);
    const formData = new FormData();
    formData.append('file_id', fileId);
    formData.append('x', coords.x);
    formData.append('y', coords.y);
    formData.append('signature_text', signature);

    try {
      const response = await axios.post(`${API_BASE}/sign`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setSignedFileId(response.data.signed_file_id);
    } catch (error) {
      alert('Signing failed: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  const downloadSigned = () => {
    window.open(`${API_BASE}/download/${signedFileId}`, '_blank');
  };

  const reset = () => {
    setFile(null);
    setFileId(null);
    setCoords({ x: 0, y: 0 });
    setSignedFileId(null);
    setSignature('');
  };

  if (!token) {
    return (
      <div className="auth-container">
        {loading && <div className="loading-overlay"><div className="spinner"></div></div>}
        <motion.div 
          className="auth-card"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="logo" style={{ marginBottom: '2rem', justifyContent: 'center' }}>
            <FileText size={32} />
            <span>DocuSign Pro</span>
          </div>
          <h2 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h2>
          <form onSubmit={handleAuth}>
            {!isLogin && (
              <div className="input-group">
                <label>Full Name</label>
                <input 
                  type="text" 
                  required 
                  placeholder="e.g. John Doe"
                  value={fullName} 
                  onChange={e => setFullName(e.target.value)} 
                />
              </div>
            )}
            <div className="input-group">
              <label>Username</label>
              <input 
                type="text" 
                required 
                placeholder="Choose a username"
                value={username} 
                onChange={e => setUsername(e.target.value)} 
              />
            </div>
            <div className="input-group">
              <label>Password</label>
              <input 
                type="password" 
                required 
                placeholder="Min 8 characters"
                value={password} 
                onChange={e => setPassword(e.target.value)} 
              />
            </div>
            <button className="btn btn-primary" type="submit">
              {isLogin ? <LogIn size={20}/> : <UserPlus size={20}/>}
              {isLogin ? 'Sign In' : 'Register'}
            </button>
          </form>
          <p style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            {isLogin ? "Don't have an account?" : "Already have an account?"}
            <button 
              className="btn btn-secondary" 
              style={{ display: 'inline', width: 'auto', padding: '0 0.5rem', border: 'none', color: 'var(--primary)', fontWeight: '600' }}
              onClick={() => setIsLogin(!isLogin)}
            >
              {isLogin ? 'Register' : 'Login'}
            </button>
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {loading && (
        <div className="loading-overlay">
          <div className="spinner"></div>
        </div>
      )}

      <header>
        <div className="logo">
          <FileText size={32} />
          <span>DocuSign Pro</span>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          {file && (
            <button className="btn btn-secondary" style={{ width: 'auto' }} onClick={reset}>
              <X size={18} /> Reset
            </button>
          )}
          <button className="btn btn-secondary" style={{ width: 'auto', color: '#ef4444' }} onClick={handleLogout}>
            <LogOut size={18} /> Logout
          </button>
        </div>
      </header>

      <main className="main-content">
        <motion.div 
          className="canvas-area"
          ref={canvasRef}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {fileId ? (
            <div style={{ position: 'relative', width: '100%', height: '100%' }}>
               <iframe 
                  src={`${API_BASE}/view/${fileId}.pdf#toolbar=0`}
                  style={{ width: '100%', height: '100%', border: 'none' }}
                  title="PDF Preview"
               />
               {!signedFileId && (
                 <div 
                    onClick={handleCanvasClick}
                    style={{ position: 'absolute', inset: 0, cursor: 'crosshair', zIndex: 10 }} 
                 />
               )}
               {coords.displayX && (
                 <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    style={{ 
                      left: coords.displayX, 
                      top: coords.displayY,
                      position: 'absolute',
                      zIndex: 11,
                      transform: 'translate(-50%, -50%)'
                    }}
                    className="signature-overlay"
                  >
                    {signature || 'Sign Here'}
                  </motion.div>
               )}
            </div>
          ) : (
            <div className="upload-placeholder">
              <Upload className="upload-icon" />
              <h2>Upload Document</h2>
              <p>Drag and drop your PDF here or click to browse</p>
              <input 
                type="file" 
                accept=".pdf" 
                onChange={handleFileUpload} 
                style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
              />
            </div>
          )}
        </motion.div>

        <aside className="sidebar">
          <motion.div className="card" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <h3>Document Signing</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
              Finalize your signature placement
            </p>

            <div className="input-group">
              <label>Full Name (Signature)</label>
              <input 
                type="text" 
                placeholder="Enter signature text" 
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                disabled={signedFileId}
              />
            </div>

            <div className="input-group">
              <label>Placement Coordinates</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input type="text" readOnly value={`X: ${Math.round(coords.x)} pt`} />
                <input type="text" readOnly value={`Y: ${Math.round(coords.y)} pt`} />
              </div>
            </div>

            {!signedFileId ? (
              <button 
                className="btn btn-primary" 
                disabled={!fileId || !signature || !coords.displayX}
                onClick={handleSign}
              >
                <CheckCircle size={20} /> Apply Signature
              </button>
            ) : (
              <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }}>
                <div className="success-badge" style={{ marginBottom: '1rem', width: '100%', justifyContent: 'center' }}>
                   <CheckCircle size={16} /> Signature Applied
                </div>
                <button className="btn" style={{ background: 'var(--accent)', color: 'white' }} onClick={downloadSigned}>
                  <Download size={20} /> Download PDF
                </button>
              </motion.div>
            )}
          </motion.div>

          <div className="card" style={{ background: '#f8fafc' }}>
            <h4 style={{ marginBottom: '0.5rem' }}>Tips</h4>
            <ul style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', paddingLeft: '1.2rem' }}>
              <li>PDFs up to 10MB supported</li>
              <li>Signature will appear in "Dancing Script" font</li>
              <li>Click precisely where you want the text to start</li>
            </ul>
          </div>
        </aside>
      </main>
    </div>
  );
}

export default App;
