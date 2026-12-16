import React, { useState, useMemo, useEffect } from 'react';
import { api } from '../../services/api';

export default function CreatePlanModal({
  products,
  stockSummary,
  onClose,
  onSuccess,
  onOpenCreateProduct,
}) {
  const [productId, setProductId] = useState(products[0]?.productId || '');
  const [materialId, setMaterialId] = useState(stockSummary[0]?.materialId || '');
  const [targetQuantity, setTargetQuantity] = useState(100);
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [priority, setPriority] = useState('Medium');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Initialize materialId when stockSummary loads
  useEffect(() => {
    if (!materialId && stockSummary.length > 0) {
      setMaterialId(stockSummary[0].materialId);
    }
  }, [stockSummary, materialId]);

  // Find currently selected raw material
  const selectedMaterial = useMemo(() => {
    if (!materialId) return stockSummary[0] || null;
    return stockSummary.find((m) => m.materialId === Number(materialId)) || null;
  }, [stockSummary, materialId]);

  // Compute live verified stock readiness for selected raw material (E3 Business Rule)
  const availableStock = selectedMaterial ? Number(selectedMaterial.availableStock || 0) : 0;
  const hasSufficientStock = Boolean(selectedMaterial) && availableStock >= targetQuantity && targetQuantity > 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!productId) {
      setError('Please select a product for production planning.');
      return;
    }

    if (!materialId) {
      setError('Please select the raw material required to manufacture this product.');
      return;
    }

    if (targetQuantity <= 0) {
      setError('Target quantity must be greater than 0.');
      return;
    }

    if (!hasSufficientStock) {
      setError(
        `Material readiness check failed: Available verified stock of '${selectedMaterial?.materialName}' (${availableStock} ${selectedMaterial?.unit || 'units'}) is less than the requested target quantity (${targetQuantity} units). Please verify incoming material orders first.`
      );
      return;
    }

    setLoading(true);
    try {
      const res = await api.productionPlans.create({
        productId: parseInt(productId, 10),
        materialId: parseInt(materialId, 10),
        targetQuantity: parseInt(targetQuantity, 10),
        startDate,
        endDate,
        priority,
      });

      onSuccess(
        res.data?.message ||
          `Production plan for ${targetQuantity} units created successfully with verified materials. Handed over to Production Supervisor for batch generation!`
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
          <h3>Create Master Production Plan</h3>
          <button className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert-box error">{error}</div>}

            {/* LIVE MATERIAL READINESS CHECK CARD */}
            <div className={`readiness-card ${hasSufficientStock ? 'ready' : 'warning'}`}>
              <div className="readiness-icon">{hasSufficientStock ? '[In Stock] ' : '[Low] '}</div>
              <div className="readiness-details">
                <h4>
                  {hasSufficientStock
                    ? 'Material Readiness Check: PASSED'
                    : 'Material Readiness Check: SHORTAGE DETECTED'}
                </h4>
                <p>
                  {selectedMaterial ? (
                    hasSufficientStock ? (
                      <>
                        Verified available stock of <strong>{selectedMaterial.materialName}</strong> ({availableStock} {selectedMaterial.unit}) covers the requested{' '}
                        <strong>{targetQuantity} {selectedMaterial.unit}</strong>. Ready to lock materials for this plan.
                      </>
                    ) : (
                      <>
                        Available verified stock for <strong>{selectedMaterial.materialName}</strong> is only{' '}
                        <strong>{availableStock} {selectedMaterial.unit}</strong>, but target is{' '}
                        <strong>{targetQuantity} {selectedMaterial.unit}</strong>. Deficit of {Math.max(0, targetQuantity - availableStock)} {selectedMaterial.unit}. Verify raw material orders before proceeding.
                      </>
                    )
                  ) : (
                    'Please select a raw material to check inventory readiness.'
                  )}
                </p>
              </div>
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <label style={{ margin: 0 }}>Garment Product *</label>
                {onOpenCreateProduct && (
                  <button
                    type="button"
                    onClick={onOpenCreateProduct}
                    style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.78rem', cursor: 'pointer', fontWeight: 600 }}
                  >
                    + Add New Product
                  </button>
                )}
              </div>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                required
              >
                <option value="">-- Select Product --</option>
                {products.map((p) => (
                  <option key={p.productId} value={p.productId}>
                    {p.productName} ({p.category} - {p.unit})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Required Raw Material (Fabric / Trims) *</label>
              <select
                value={materialId}
                onChange={(e) => setMaterialId(e.target.value)}
                required
              >
                <option value="">-- Select Raw Material to Consume --</option>
                {stockSummary.map((m) => (
                  <option key={m.materialId} value={m.materialId}>
                    {m.materialName} ({m.category}) — {m.availableStock} {m.unit} available
                  </option>
                ))}
              </select>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Select the verified fabric or trim inventory reserved for this garment production run.
              </span>
            </div>

            <div className="form-group">
              <label>Target Quantity (Garment Units) *</label>
              <input
                type="number"
                min="1"
                value={targetQuantity}
                onChange={(e) => setTargetQuantity(parseInt(e.target.value, 10) || 0)}
                required
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Each garment requires 1 unit of the selected verified raw material stock.
              </span>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Production Start Date *</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Target End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Production Priority (E3 Scheduler)</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="High">High (Urgent customer delivery)</option>
                <option value="Medium">Medium (Standard batch scheduling)</option>
                <option value="Low">Low (Buffer production)</option>
              </select>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-logout" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary-action"
              disabled={loading || !hasSufficientStock}
              style={{ opacity: !hasSufficientStock ? 0.6 : 1 }}
            >
              {loading ? 'Validating & Saving...' : 'Confirm & Save Production Plan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
