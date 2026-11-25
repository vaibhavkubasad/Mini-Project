import React, { useState } from 'react';
import { api } from '../../services/api';

export default function CreateProductModal({ onClose, onSuccess }) {
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Apparel');
  const [unit, setUnit] = useState('pcs');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!productName.trim()) {
      setError('Product name is required (e.g. Classic Oxford Button-Down Shirt).');
      return;
    }
    if (productName.trim().length < 3) {
      setError('Product name must be at least 3 characters long.');
      return;
    }
    if (!unit.trim()) {
      setError('Measurement unit is required (e.g. pcs, sets, units).');
      return;
    }

    setLoading(true);
    try {
      await api.products.create({
        productName,
        category,
        unit,
        description,
      });

      onSuccess(`Product '${productName}' added to manufacturing catalog.`);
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
          <h3>👔 Add New Garment Product</h3>
          <button className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert-box error">{error}</div>}

            <div className="form-group">
              <label>Product Name *</label>
              <input
                type="text"
                placeholder="e.g. Classic Oxford Button-Down Shirt"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Category *</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="Apparel">Apparel</option>
                  <option value="Formalwear">Formalwear</option>
                  <option value="Casualwear">Casualwear</option>
                  <option value="Sportswear">Sportswear</option>
                  <option value="Uniforms">Uniforms</option>
                </select>
              </div>

              <div className="form-group">
                <label>Unit *</label>
                <input
                  type="text"
                  placeholder="e.g. pcs, sets, units"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Product Description</label>
              <textarea
                rows="2"
                placeholder="e.g. Men's long-sleeve cotton shirt with chest pocket and barrel cuffs"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-logout" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn-primary-action" disabled={loading}>
              {loading ? 'Creating...' : 'Save Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
