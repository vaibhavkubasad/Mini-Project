import React, { useState } from 'react';
import { api } from '../../services/api';

export default function CreateBatchModal({
  plans,
  initialPlanId,
  onClose,
  onSuccess,
}) {
  const [selectedPlanId, setSelectedPlanId] = useState(
    initialPlanId || plans[0]?.planId || ''
  );
  const selectedPlan = plans.find((p) => p.planId === Number(selectedPlanId));

  const totalAllocated =
    selectedPlan?.batches?.reduce((sum, b) => sum + b.quantity, 0) || 0;
  const remainingCapacity = selectedPlan
    ? Math.max(0, selectedPlan.targetQuantity - totalAllocated)
    : 100;

  const [quantity, setQuantity] = useState(
    remainingCapacity > 0 ? Math.min(remainingCapacity, 100) : 0
  );
  const [batchNumber, setBatchNumber] = useState('');
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!selectedPlanId) {
      setError('Please select a production plan created by the General Manager.');
      return;
    }

    if (quantity <= 0) {
      setError('Batch quantity must be greater than 0.');
      return;
    }

    if (quantity > remainingCapacity) {
      setError(
        `Requested quantity (${quantity}) exceeds remaining plan capacity (${remainingCapacity} units).`
      );
      return;
    }

    setLoading(true);
    try {
      const res = await api.batches.create({
        planId: Number(selectedPlanId),
        quantity: Number(quantity),
        batchNumber: batchNumber.trim() || undefined,
        startDate,
      });

      onSuccess(
        res.data?.message ||
          `Batch created successfully for ${quantity} units with standard stages: Cutting → Stitching → Embroidery → Finishing.`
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
          <h3>⚙️ Generate Production Batch</h3>
          <button className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert-box error">{error}</div>}

            <div className="form-group">
              <label>Select Master Production Plan (from GM) *</label>
              <select
                value={selectedPlanId}
                onChange={(e) => {
                  setSelectedPlanId(e.target.value);
                  const p = plans.find((x) => x.planId === Number(e.target.value));
                  if (p) {
                    const alloc =
                      p.batches?.reduce((sum, b) => sum + b.quantity, 0) || 0;
                    const rem = Math.max(0, p.targetQuantity - alloc);
                    setQuantity(rem > 0 ? Math.min(rem, 100) : 0);
                  }
                }}
                required
              >
                <option value="">-- Choose Master Plan --</option>
                {plans.map((p) => {
                  const alloc =
                    p.batches?.reduce((sum, b) => sum + b.quantity, 0) || 0;
                  const rem = Math.max(0, p.targetQuantity - alloc);
                  return (
                    <option key={p.planId} value={p.planId}>
                      Plan #{p.planId}: {p.product?.productName} (Target: {p.targetQuantity} | Remaining: {rem})
                    </option>
                  );
                })}
              </select>
            </div>

            {selectedPlan && (
              <div className="alert-box info" style={{ marginBottom: '1.25rem' }}>
                <div>
                  <strong>Product:</strong> {selectedPlan.product?.productName} &bull;{' '}
                  <strong>Target Quantity:</strong> {selectedPlan.targetQuantity} units
                  {selectedPlan.rawMaterial && (
                    <div style={{ marginTop: '3px', fontSize: '0.8rem', color: '#047857' }}>
                      🧵 <strong>Allocated Material:</strong> {selectedPlan.rawMaterial.materialName} ({selectedPlan.rawMaterial.requiredQuantity || selectedPlan.targetQuantity} {selectedPlan.rawMaterial.unit})
                    </div>
                  )}
                  <div style={{ marginTop: '4px', fontSize: '0.78rem' }}>
                    Already Allocated: {totalAllocated} units &bull; Remaining Unplanned Capacity:{' '}
                    <strong>{remainingCapacity} units</strong>
                  </div>
                </div>
              </div>
            )}

            <div className="form-row">
              <div className="form-group">
                <label>Batch Quantity (Garment Units) *</label>
                <input
                  type="number"
                  min="1"
                  max={remainingCapacity || undefined}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value) || 0)}
                  required
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Max allowable: {remainingCapacity} units
                </span>
              </div>

              <div className="form-group">
                <label>Batch Number / Code</label>
                <input
                  type="text"
                  placeholder="Auto-generated if left blank"
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Floor Production Start Date *</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>

            <div style={{ backgroundColor: '#faf9f6', padding: '12px', borderRadius: '8px', border: '1px solid var(--line)' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text)', marginBottom: '4px' }}>
                Standard Sequential Stages Initialized:
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--slate-700)' }}>
                1. Cutting &rarr; 2. Stitching &rarr; 3. Embroidery &rarr; 4. Finishing
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-logout" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary-action"
              disabled={loading || remainingCapacity <= 0}
            >
              {loading ? 'Initializing Batch...' : 'Generate Batch on Floor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
