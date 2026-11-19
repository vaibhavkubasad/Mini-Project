import React, { useState } from 'react';
import { api } from '../../services/api';

export default function InitialSetupModal({ onClose, onSuccess }) {
  const [username, setUsername] = useState('general.manager');
  const [password, setPassword] = useState('factory123');
  const [name, setName] = useState('Rajesh Sharma');
  const [role, setRole] = useState('General Manager');
  const [contactNo, setContactNo] = useState('+91 98765 00001');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    setLoading(true);
    try {
      await api.auth.setupInitial({
        username,
        password,
        name,
        role,
        contactNo,
      });

      onSuccess(`First account for ${name} (${role}) initialized successfully! You can now log in.`);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>⚡ Initialize First User Account</h3>
          <button className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert-box error">{error}</div>}

            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Your database has zero users right now. Set up your primary user account below to unlock the system.
            </p>

            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Username *</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Password *</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>System Role *</label>
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="General Manager">General Manager (Phase 1 Lead)</option>
                  <option value="Admin">Admin</option>
                  <option value="Production Supervisor">Production Supervisor</option>
                  <option value="Quality Inspector">Quality Inspector</option>
                  <option value="Sales Manager">Sales Manager</option>
                </select>
              </div>

              <div className="form-group">
                <label>Contact Phone</label>
                <input
                  type="text"
                  value={contactNo}
                  onChange={(e) => setContactNo(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-logout" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn-primary-action" disabled={loading}>
              {loading ? 'Creating User...' : 'Initialize & Enable Login'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
