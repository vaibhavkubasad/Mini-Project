import React, { useState } from 'react';
import { api } from '../../services/api';

export default function CreateSupplierModal({ onClose, onSuccess }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [contactNo, setContactNo] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Supplier / company name is required.');
      return;
    }
    if (!email.trim()) {
      setError('Email address is required. It must be unique for each supplier.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError('Please enter a valid email address (e.g. orders@supplier.com).');
      return;
    }
    if (!contactNo.trim()) {
      setError('Contact phone number is required.');
      return;
    }
    if (!address.trim()) {
      setError('Factory / mill address is required.');
      return;
    }

    setLoading(true);
    try {
      await api.suppliers.create({
        name,
        email,
        contactNo,
        address,
      });

      onSuccess(`Supplier '${name}' added successfully to directory.`);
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
          <h3>🏢 Add New Raw Material Supplier</h3>
          <button className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert-box error">{error}</div>}

            <div className="form-group">
              <label>Supplier / Company Name *</label>
              <input
                type="text"
                placeholder="e.g. Vardhman Textiles Ltd."
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Email Address (Unique) *</label>
              <input
                type="email"
                placeholder="e.g. orders@vardhman.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Contact Phone Number *</label>
              <input
                type="text"
                placeholder="e.g. +91 98765 43210"
                value={contactNo}
                onChange={(e) => setContactNo(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Factory / Mill Address *</label>
              <textarea
                rows="2"
                placeholder="e.g. Plot 42, Industrial Area, Ludhiana, Punjab"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-logout" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn-primary-action" disabled={loading}>
              {loading ? 'Adding Supplier...' : 'Save Supplier'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
