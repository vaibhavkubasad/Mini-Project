import React, { useState } from 'react';
import { api } from '../../services/api';

export default function RecordReceiptModal({ order, onClose, onSuccess }) {
  const totalOrdered = order.items?.reduce((sum, it) => sum + Number(it.quantity), 0) || 100;
  const [receivedQuantity, setReceivedQuantity] = useState(totalOrdered);
  const [receivedDate, setReceivedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [condition, setCondition] = useState('Good');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (receivedQuantity <= 0) {
      setError('Received quantity must be greater than 0.');
      return;
    }

    setLoading(true);
    try {
      await api.materialOrders.recordReceipt(order.orderId, {
        receivedQuantity: parseFloat(receivedQuantity),
        receivedDate,
        condition,
      });

      onSuccess(
        `Receipt recorded for Order #${order.orderId} (${receivedQuantity} units, Condition: ${condition}). Order moved to "Received" status.`
      );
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
          <h3>📥 Record Delivery Receipt (US-04)</h3>
          <button className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert-box error">{error}</div>}

            <div className="alert-box info" style={{ marginBottom: '1rem' }}>
              <div>
                <strong>Order #{order.orderId}</strong> &bull; Supplier: {order.supplier?.name}
                <div style={{ fontSize: '0.8rem', marginTop: '4px' }}>
                  Total Ordered: {totalOrdered} units across {order.items?.length || 1} material line(s).
                </div>
              </div>
            </div>

            <div className="form-group">
              <label>Received Quantity (units/meters) *</label>
              <input
                type="number"
                min="0.1"
                step="any"
                value={receivedQuantity}
                onChange={(e) => setReceivedQuantity(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Delivery Receipt Date *</label>
              <input
                type="date"
                value={receivedDate}
                onChange={(e) => setReceivedDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Material Condition *</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                required
              >
                <option value="Good">Good (Ready for General Manager Verification)</option>
                <option value="Acceptable">Acceptable (Meets standard tolerance)</option>
                <option value="Damaged">Damaged (Will block GM Verification until rectified)</option>
              </select>
            </div>

            {condition === 'Damaged' && (
              <div className="alert-box error" style={{ fontSize: '0.8rem' }}>
                ⚠️ Warning: Marking receipt condition as "Damaged" will strictly block General Manager verification per Phase 1 business rules.
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-logout" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn-primary-action" disabled={loading}>
              {loading ? 'Saving Receipt...' : 'Save Delivery Receipt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
