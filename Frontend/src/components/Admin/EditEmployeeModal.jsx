import React, { useState } from 'react';
import { api } from '../../services/api';

export default function EditEmployeeModal({ employee, rolesList, onClose, onSuccess }) {
  const [name, setName] = useState(employee.name || '');
  const [role, setRole] = useState(employee.role || 'Production Supervisor');
  const [contactNo, setContactNo] = useState(employee.contactNo || '');
  const [status, setStatus] = useState(employee.status || 'Active');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        role,
        contactNo: contactNo.trim() || undefined,
        status,
      };

      if (newPassword.trim()) {
        payload.password = newPassword.trim();
      }

      await api.auth.updateUser(employee.userId, payload);

      onSuccess(`Employee '${name}' updated successfully (Role: ${role}, Status: ${status}).`);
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
          <h3>✏️ Edit Employee & Reassign Role</h3>
          <button className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert-box error">{error}</div>}

            <div className="alert-box info" style={{ marginBottom: '1rem' }}>
              <div>
                <strong>Username:</strong> {employee.username} &bull; <strong>ID:</strong> #{employee.userId}
              </div>
            </div>

            <div className="form-group">
              <label>Full Employee Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Assigned Role *</label>
                <select value={role} onChange={(e) => setRole(e.target.value)} required>
                  {rolesList.map((r) => (
                    <option key={r.id || r.name} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Account Status *</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)} required>
                  <option value="Active">Active (Permitted to log in)</option>
                  <option value="Inactive">Inactive (Access suspended)</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Contact Phone</label>
                <input
                  type="text"
                  value={contactNo}
                  onChange={(e) => setContactNo(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Reset Password (Optional)</label>
                <input
                  type="password"
                  placeholder="Leave blank to keep unchanged"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-logout" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn-primary-action" disabled={loading}>
              {loading ? 'Saving Changes...' : 'Save Employee Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
