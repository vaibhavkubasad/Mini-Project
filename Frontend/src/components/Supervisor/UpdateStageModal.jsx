import React, { useState } from 'react';
import { api } from '../../services/api';

export default function UpdateStageModal({ batch, onClose, onSuccess }) {
  const stages = batch.stages || [];
  const [selectedStageId, setSelectedStageId] = useState(
    stages[0]?.stageId || ''
  );
  const selectedStage = stages.find((s) => s.stageId === Number(selectedStageId));

  const [newStatus, setNewStatus] = useState(
    selectedStage?.status === 'Pending' ? 'In Progress' : 'Completed'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!selectedStageId) {
      setError('Please select a stage to update.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.batches.updateStageStatus(
        batch.batchId,
        Number(selectedStageId),
        newStatus
      );

      onSuccess(
        res.data?.message ||
          `Stage '${selectedStage?.stageName}' for batch '${batch.batchNumber}' updated to '${newStatus}'.`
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
          <h3>🔄 Supervise & Update Stage Status (US-07)</h3>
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
                <strong>Total Batch Quantity:</strong> {batch.quantity} units
              </div>
            </div>

            <div className="form-group">
              <label>Select Stage to Supervise *</label>
              <select
                value={selectedStageId}
                onChange={(e) => {
                  setSelectedStageId(e.target.value);
                  const st = stages.find((s) => s.stageId === Number(e.target.value));
                  if (st) {
                    setNewStatus(st.status === 'Pending' ? 'In Progress' : 'Completed');
                  }
                }}
                required
              >
                {stages.map((st, idx) => (
                  <option key={st.stageId} value={st.stageId}>
                    Stage {idx + 1}: {st.stageName} (Current: {st.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>New Stage Status *</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                required
              >
                <option value="In Progress">In Progress (Workstation actively processing)</option>
                <option value="Completed">Completed (Ready for next workstation)</option>
                <option value="Pending">Pending (Not Started)</option>
              </select>
            </div>

            <div
              style={{
                backgroundColor: '#f8fafc',
                padding: '12px 14px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                fontSize: '0.8rem',
                color: '#475569',
              }}
            >
              <strong>🔒 Strict Sequential Rule:</strong>
              <div style={{ marginTop: '4px' }}>
                &bull; <strong>Stitching</strong> requires <strong>Cutting</strong> to be Completed first.
                <br />
                &bull; <strong>Embroidery</strong> requires <strong>Stitching</strong> to be Completed first.
                <br />
                &bull; <strong>Finishing</strong> requires <strong>Embroidery</strong> to be Completed first.
                <br />
                &bull; Completing <strong>Finishing</strong> marks the whole batch as <strong>Completed</strong>, making goods ready for Quality Inspection!
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-logout" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn-primary-action" disabled={loading}>
              {loading ? 'Saving Stage...' : 'Apply Stage Transition'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
