import React, { useState } from 'react';
import { api } from '../../services/api';

export default function CreateEmployeeModal({ rolesList, onClose, onSuccess }) {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('factory123');
  const [role, setRole] = useState(rolesList[1]?.name || 'General Manager');
  const [contactNo, setContactNo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Employee full name is required (e.g. Ramesh Kulkarni).');
      return;
    }
    if (!username.trim()) {
      setError('System username is required. It will be used by this employee to log in.');
      return;
    }
    if (/\s/.test(username.trim())) {
      setError('Username must not contain spaces. Use dots or underscores instead (e.g. ramesh.kulkarni).');
      return;
    }
    if (!password.trim()) {
      setError('Password is required.');
      return;
    }
    if (password.trim().length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (contactNo.trim() && !/^[\d\s+\-]{7,15}$/.test(contactNo.trim())) {
      setError('Contact number appears invalid. Enter a valid phone number (e.g. +91 98765 12345).');
      return;
    }

    setLoading(true);
    try {
      await api.auth.createUser({
        name: name.trim(),
        username: username.trim(),
        password: password.trim(),
        role,
        contactNo: contactNo.trim() || undefined,
      });

      onSuccess(`Employee '${name}' registered with role '${role}' successfully.`);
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
          <h3>👥 Add New Employee & Assign Role</h3>
          <button className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert-box error">{error}</div>}

            <div className="form-group">
              <label>Full Employee Name *</label>
              <input
                type="text"
                placeholder="e.g. Ramesh Kulkarni"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!username && e.target.value) {
                    setUsername(e.target.value.toLowerCase().replace(/\s+/g, '.'));
                  }
                }}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>System Username *</label>
                <input
                  type="text"
                  placeholder="e.g. ramesh.kulkarni"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Temporary Password *</label>
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Assign Factory Role *</label>
                <select value={role} onChange={(e) => setRole(e.target.value)} required>
                  {rolesList.map((r) => (
                    <option key={r.id || r.name} value={r.name}>
                      {r.name} ({r.badge || 'System Role'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Contact Phone</label>
                <input
                  type="text"
                  placeholder="e.g. +91 98765 12345"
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
              {loading ? 'Adding Employee...' : 'Save & Assign Role'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
