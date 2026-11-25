import React, { useState } from 'react';
import { api } from '../../services/api';

export default function CreateMaterialModal({ onClose, onSuccess }) {
  const [materialName, setMaterialName] = useState('');
  const [category, setCategory] = useState('Fabric');
  const [unit, setUnit] = useState('Meters');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!materialName.trim()) {
      setError('Raw material name is required (e.g. 100% Cotton Twill Fabric 180 GSM).');
      return;
    }
    if (materialName.trim().length < 3) {
      setError('Material name must be at least 3 characters long.');
      return;
    }

    setLoading(true);
    try {
      await api.rawMaterials.create({
        materialName,
        category,
        unit,
        description,
      });

      onSuccess(`Raw material '${materialName}' registered in catalog.`);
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
          <h3>🧵 Register New Raw Material</h3>
          <button className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert-box error">{error}</div>}

            <div className="form-group">
              <label>Raw Material Name *</label>
              <input
                type="text"
                placeholder="e.g. 100% Combed Cotton Twill 180 GSM"
                value={materialName}
                onChange={(e) => setMaterialName(e.target.value)}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Category *</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="Fabric">Fabric</option>
                  <option value="Thread">Thread</option>
                  <option value="Trims">Trims & Buttons</option>
                  <option value="Accessories">Accessories & Zippers</option>
                  <option value="Packaging">Packaging Material</option>
                </select>
              </div>

              <div className="form-group">
                <label>Measurement Unit *</label>
                <select value={unit} onChange={(e) => setUnit(e.target.value)}>
                  <option value="Meters">Meters</option>
                  <option value="Yards">Yards</option>
                  <option value="Spools">Spools</option>
                  <option value="Pieces">Pieces</option>
                  <option value="Rolls">Rolls</option>
                  <option value="Kilograms">Kilograms</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Description / Technical Specification</label>
              <textarea
                rows="2"
                placeholder="e.g. Pre-shrunk cotton fabric, width 58 inches, colorfastness Grade 4"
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
              {loading ? 'Registering...' : 'Save Raw Material'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
