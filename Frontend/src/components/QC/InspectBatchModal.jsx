import React, { useState } from 'react';
import { api } from '../../services/api';

export default function InspectBatchModal({ batch, mode = 'reject', onClose, onSuccess }) {
  const [rejectionReason, setRejectionReason] = useState('');
  const [defectiveQuantity, setDefectiveQuantity] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const latest = batch.inspections?.[0];
  const alreadyInspected = Boolean(latest);

  const handleConfirmRejection = async (e) => {
    e.preventDefault();
    setError(null);

    if (!rejectionReason.trim()) {
      setError('Rejection reason is required before submitting.');
      return;
    }

    if (defectiveQuantity !== '') {
      const qty = Number(defectiveQuantity);
      if (isNaN(qty) || qty < 0 || qty > batch.quantity) {
        setError(`Defective quantity must be between 0 and ${batch.quantity}.`);
        return;
      }
    }

    setLoading(true);
    try {
      await api.qc.submitInspection({
        batchId: batch.batchId,
        result: 'Rejected',
        reworkReason: rejectionReason.trim(),
        defectiveQuantity: defectiveQuantity !== '' ? Number(defectiveQuantity) : undefined,
        remarks: rejectionReason.trim(),
      });

      onSuccess(
        `Batch #${batch.batchNumber} (ID: ${batch.batchId}) marked REWORK_REQUIRED and sent to Production Supervisor.`
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to submit rejection.');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!window.confirm(`Approve Batch #${batch.batchNumber} (ID: ${batch.batchId}) as QC Approved?`)) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await api.qc.submitInspection({
        batchId: batch.batchId,
        result: 'Accepted',
        remarks: 'QC Approved for Sales.',
      });
      onSuccess(
        `Batch #${batch.batchNumber} (ID: ${batch.batchId}) marked QC Approved and forwarded to Sales Manager.`
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to approve batch.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>
            {mode === 'reject'
              ? `Reject Batch #${batch.batchNumber} (ID: ${batch.batchId})`
              : `Batch #${batch.batchNumber} (ID: ${batch.batchId}) Details`}
          </h3>
          <button type="button" className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleConfirmRejection}>
          <div className="modal-body">
            {error && <div className="modal-error-banner">{error}</div>}

            <div
              style={{
                marginBottom: '1rem',
                padding: '12px 14px',
                background: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                fontSize: '0.88rem',
                lineHeight: 1.65,
              }}
            >
              <div>
                <strong>Batch ID:</strong> #{batch.batchId} &nbsp;|&nbsp; <strong>Batch Number:</strong> {batch.batchNumber}
              </div>
              <div>
                <strong>Product:</strong> {batch.productionPlan?.product?.productName || 'Manufactured Shirts'} (
                {batch.productionPlan?.product?.category || 'Apparel'})
              </div>
              <div>
                <strong>Total Quantity:</strong> {batch.quantity} {batch.productionPlan?.product?.unit || 'pcs'}
              </div>
              <div>
                <strong>Submitted By:</strong> {batch.productionPlan?.creator?.name || 'Production Supervisor'}
              </div>
              {batch.stages && batch.stages.length > 0 && (
                <div>
                  <strong>Completed Stages:</strong>{' '}
                  {batch.stages.map((s) => `${s.stageName} (${s.status})`).join(' → ')}
                </div>
              )}
            </div>

            {alreadyInspected ? (
              <div className="alert-box success" style={{ marginBottom: 0 }}>
                <span>
                  This batch has already been inspected: <strong>{latest.status || latest.result}</strong>
                  {latest.remarks ? ` — "${latest.remarks}"` : ''}.
                </span>
              </div>
            ) : mode === 'reject' ? (
              <>
                <div className="form-group">
                  <label>Rejection Reason *</label>
                  <textarea
                    rows={4}
                    placeholder="Enter the reason for rejecting this batch (e.g. Loose collar stitching, fabric stain, sizing mismatch)..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      fontFamily: 'inherit',
                      fontSize: '0.9rem',
                    }}
                  />
                </div>

                <div className="form-group">
                  <label>Defective Quantity (Optional, max {batch.quantity})</label>
                  <input
                    type="number"
                    min="0"
                    max={batch.quantity}
                    placeholder={`Enter defective pieces (0 - ${batch.quantity})`}
                    value={defectiveQuantity}
                    onChange={(e) => setDefectiveQuantity(e.target.value)}
                  />
                </div>
              </>
            ) : (
              <p style={{ fontSize: '0.88rem', color: 'var(--muted)', margin: 0 }}>
                Review the batch details above. You can approve this batch for Sales or reject it for rework.
              </p>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-logout" onClick={onClose} disabled={loading}>
              {alreadyInspected ? 'Close' : 'Cancel'}
            </button>
            {!alreadyInspected && mode === 'reject' && (
              <button
                type="submit"
                className="btn-primary-action"
                disabled={loading}
                style={{ backgroundColor: '#dc2626', borderColor: '#dc2626' }}
              >
                {loading ? 'Submitting...' : 'Confirm Rejection'}
              </button>
            )}
            {!alreadyInspected && mode === 'details' && (
              <button
                type="button"
                className="btn-primary-action"
                disabled={loading}
                style={{ backgroundColor: '#16a34a', borderColor: '#16a34a' }}
                onClick={handleApprove}
              >
                {loading ? 'Approving...' : 'Approve Batch'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
