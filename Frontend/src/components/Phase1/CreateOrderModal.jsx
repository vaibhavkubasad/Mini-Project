import React, { useState } from 'react';
import { api } from '../../services/api';

export default function CreateOrderModal({ suppliers, rawMaterials, onClose, onSuccess }) {
  const [supplierId, setSupplierId] = useState(suppliers[0]?.supplierId || '');
  const [requiredDate, setRequiredDate] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [items, setItems] = useState([
    { materialId: rawMaterials[0]?.materialId || '', quantity: 100 },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleAddItem = () => {
    setItems([
      ...items,
      { materialId: rawMaterials[0]?.materialId || '', quantity: 50 },
    ]);
  };

  const handleRemoveItem = (index) => {
    if (items.length === 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...items];
    updated[index][field] = field === 'quantity' ? parseFloat(value) || 0 : parseInt(value, 10);
    setItems(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!supplierId) {
      setError('Please select a supplier from the list before creating this order.');
      return;
    }

    for (let i = 0; i < items.length; i++) {
      if (!items[i].materialId) {
        setError(`Line item ${i + 1}: Please select a raw material.`);
        return;
      }
      if (!items[i].quantity || items[i].quantity <= 0) {
        setError(`Line item ${i + 1}: Quantity must be greater than zero.`);
        return;
      }
    }

    // Check for duplicate materials in the same order
    const matIds = items.map((it) => it.materialId);
    const dupId = matIds.find((id, idx) => matIds.indexOf(id) !== idx);
    if (dupId) {
      const dupMat = rawMaterials.find((m) => m.materialId === Number(dupId));
      setError(`'${dupMat?.materialName || 'A raw material'}' is added more than once. Please combine into a single line item with the total quantity.`);
      return;
    }

    setLoading(true);
    try {
      await api.materialOrders.create({
        supplierId: parseInt(supplierId, 10),
        requiredDate,
        items: items.map((it) => ({
          materialId: parseInt(it.materialId, 10),
          quantity: it.quantity,
        })),
      });

      onSuccess('Material order created successfully with status "Pending".');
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
          <h3>📦 Create Raw Material Order</h3>
          <button className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert-box error">{error}</div>}

            <div className="form-group">
              <label>Select Supplier *</label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                required
              >
                <option value="">-- Choose Supplier --</option>
                {suppliers.map((s) => (
                  <option key={s.supplierId} value={s.supplierId}>
                    {s.name} ({s.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Required Delivery Date *</label>
              <input
                type="date"
                value={requiredDate}
                onChange={(e) => setRequiredDate(e.target.value)}
                required
              />
            </div>

            <div className="order-items-builder">
              <div className="order-items-header">
                <h4>Raw Material Line Items</h4>
                <button
                  type="button"
                  className="btn-table-action"
                  onClick={handleAddItem}
                >
                  + Add Line Item
                </button>
              </div>

              {items.map((item, index) => (
                <div key={index} className="order-item-row">
                  <div>
                    <select
                      value={item.materialId}
                      onChange={(e) => handleItemChange(index, 'materialId', e.target.value)}
                      required
                    >
                      <option value="">-- Select Material --</option>
                      {rawMaterials.map((m) => (
                        <option key={m.materialId} value={m.materialId}>
                          {m.materialName} ({m.category} - {m.unit})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      placeholder="Quantity"
                      value={item.quantity || ''}
                      onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    {items.length > 1 && (
                      <button
                        type="button"
                        className="btn-remove-row"
                        onClick={() => handleRemoveItem(index)}
                        title="Remove line"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-logout" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn-primary-action" disabled={loading}>
              {loading ? 'Creating Order...' : 'Submit Material Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
