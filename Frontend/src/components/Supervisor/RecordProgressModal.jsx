import React, { useState } from 'react';
import { api } from '../../services/api';

export default function RecordProgressModal({ batch, onClose, onSuccess }) {
  const stages = batch.stages || [];
  const [selectedStageId, setSelectedStageId] = useState(
    stages[0]?.stageId || ''
  );
  const selectedStage = stages.find((s) => s.stageId === Number(selectedStageId));

  const [completedQuantity, setCompletedQuantity] = useState(batch.quantity || 100);
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!selectedStageId) {
      setError('Please select the stage where work was completed.');
      return;
    }

    if (completedQuantity <= 0) {
      setError('Processed quantity must be greater than 0.');
      return;
    }

    if (completedQuantity > batch.quantity) {
      setError(
        `Processed quantity (${completedQuantity}) cannot exceed batch total quantity (${batch.quantity}).`
      );
      return;
    }

    setLoading(true);
    try {
      const res = await api.batches.recordDailyProgress(
        batch.batchId,
        Number(selectedStageId),
        {
          completedQuantity: Number(completedQuantity),
          notes: notes.trim() || undefined,
          date,
        }
      );

      onSuccess(
        res.data?.message ||
          `Recorded progress: ${completedQuantity}/${batch.quantity} units processed for '${selectedStage?.stageName}'. General Manager notified.`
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
          <h3>📦 Update Processed Goods / Record Daily Output (US-08)</h3>
          <button className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert-box error">{error}</div>}

            <div className="alert-box info" style={{ marginBottom: '1.25rem' }}>
              <div>
                <strong>Batch:</strong> {batch.batchNumber} &bull;{' '}
                <strong>Product:</strong> {batch.productionPlan?.product?.productName || 'Garment'} &bull;{' '}
                <strong>Total Batch Size:</strong> {batch.quantity} units
              </div>
            </div>

            <div className="form-group">
              <label>Workstation Stage *</label>
              <select
                value={selectedStageId}
                onChange={(e) => setSelectedStageId(e.target.value)}
                required
              >
                {stages.map((st, idx) => (
                  <option key={st.stageId} value={st.stageId}>
                    Stage {idx + 1}: {st.stageName} (Status: {st.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Completed / Processed Units *</label>
                <input
                  type="number"
                  min="1"
                  max={batch.quantity}
                  value={completedQuantity}
                  onChange={(e) => setCompletedQuantity(Number(e.target.value) || 0)}
                  required
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Total batch size: {batch.quantity} units
                </span>
              </div>

              <div className="form-group">
                <label>Date of Production *</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Floor Shift / Operator Notes</label>
              <textarea
                rows="2"
                placeholder="e.g. Shift 1 completed 50 units. No fabric defects encountered."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div
              style={{
                backgroundColor: '#f0fdf4',
                padding: '12px 14px',
                borderRadius: '8px',
                border: '1px solid #bbf7d0',
                fontSize: '0.8rem',
                color: '#166534',
              }}
            >
              <strong>💡 Real-Time Sync with General Manager:</strong>
              <div style={{ marginTop: '4px' }}>
                Updating processed units keeps the GM Dashboard informed in real time of floor throughput.
                If processed quantity equals the full batch size ({batch.quantity} units), the stage will automatically transition to <strong>Completed</strong>!
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-logout" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn-primary-action" disabled={loading}>
              {loading ? 'Saving Output...' : 'Save Processed Goods Output'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
