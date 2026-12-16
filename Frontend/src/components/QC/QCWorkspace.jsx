import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import '../Phase1/workspace.css';
import './qc.css';
import InspectBatchModal from './InspectBatchModal';

function parseDefectiveQty(text) {
  if (!text) return '—';
  const match = text.match(/\[Defective Qty:\s*(\d+)\]/i);
  return match ? `${match[1]} pcs` : '—';
}

function stripDefectivePrefix(text) {
  if (!text) return '—';
  return text.replace(/\[Defective Qty:\s*\d+\]\s*/i, '').trim() || '—';
}

export default function QCWorkspace() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [pendingBatches, setPendingBatches] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [reworks, setReworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState(null);
  const [modalState, setModalState] = useState({ batch: null, mode: 'reject' });
  const [notification, setNotification] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr));
    }, 6000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [batchRes, inspRes, reworkRes] = await Promise.all([
        api.qc.getPendingBatches().catch(() => ({ data: [] })),
        api.qc.listInspections().catch(() => ({ data: [] })),
        api.qc.listReworks().catch(() => ({ data: [] })),
      ]);

      setPendingBatches(batchRes.data || []);
      setInspections(inspRes.data || []);
      setReworks(reworkRes.data || []);
    } catch (err) {
      showNotification('error', `Error loading QC data: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApproveBatch = async (batch) => {
    if (!window.confirm(`Approve Batch #${batch.batchNumber} (ID: ${batch.batchId}) and forward to Sales Manager?`)) {
      return;
    }

    setSubmittingId(batch.batchId);
    try {
      await api.qc.submitInspection({
        batchId: batch.batchId,
        result: 'Accepted',
        remarks: 'QC Approved for Sales.',
      });
      showNotification(
        'success',
        `Batch #${batch.batchNumber} (ID: ${batch.batchId}) marked QC Approved and forwarded to Sales Manager.`
      );
      await loadData();
    } catch (err) {
      showNotification('error', err.message || 'Failed to approve batch.');
    } finally {
      setSubmittingId(null);
    }
  };

  const pendingVerificationCount = pendingBatches.filter((b) => !b.inspections?.length).length;
  const acceptedCount = inspections.filter((i) => i.result === 'Accepted').length;
  const rejectedCount = inspections.filter((i) => i.result === 'Rejected').length;
  const activeReworkCount = reworks.filter((r) => r.status !== 'Completed').length;

  const filteredBatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pendingBatches.filter((b) => {
      const latest = b.inspections?.[0];
      const batchQcState = latest
        ? latest.result === 'Accepted'
          ? 'QC_APPROVED'
          : 'REWORK_REQUIRED'
        : 'PENDING';

      if (statusFilter !== 'ALL' && batchQcState !== statusFilter) {
        return false;
      }

      if (!q) return true;
      const productName = b.productionPlan?.product?.productName || '';
      const creatorName = b.productionPlan?.creator?.name || '';
      return (
        String(b.batchId).includes(q) ||
        (b.batchNumber || '').toLowerCase().includes(q) ||
        productName.toLowerCase().includes(q) ||
        creatorName.toLowerCase().includes(q)
      );
    });
  }, [pendingBatches, searchQuery, statusFilter]);

  const filteredInspections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return inspections;
    return inspections.filter((ins) => {
      const productName = ins.batch?.productionPlan?.product?.productName || '';
      return (
        String(ins.batch?.batchId || '').includes(q) ||
        (ins.batch?.batchNumber || '').toLowerCase().includes(q) ||
        productName.toLowerCase().includes(q) ||
        (ins.remarks || '').toLowerCase().includes(q)
      );
    });
  }, [inspections, searchQuery]);

  const renderStatusPill = (batch) => {
    const latest = batch.inspections?.[0];
    if (!latest) {
      return <span className="qc-status-pill pending">Pending QC</span>;
    }
    if (latest.result === 'Accepted') {
      return <span className="qc-status-pill approved">QC Approved</span>;
    }
    return <span className="qc-status-pill rejected">REWORK_REQUIRED</span>;
  };

  const renderBatchTable = (rows) => (
    <div className="table-card">
      <div className="table-card-header">
        <div>
          <h3 className="table-card-title">Production Batches for Quality Inspection</h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Approve finished batches for Sales or reject them with a mandatory reason for rework.
          </p>
        </div>
      </div>

      <div style={{ padding: '14px 20px 0', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
        <input
          type="text"
          className="qc-search-input"
          placeholder="Search by Batch ID, Batch Number, Product, or Supervisor..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <div className="qc-filter-group">
          {[
            { key: 'ALL', label: 'All' },
            { key: 'PENDING', label: 'Pending QC' },
            { key: 'QC_APPROVED', label: 'QC Approved' },
            { key: 'REWORK_REQUIRED', label: 'Rework Required' },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              className={`qc-filter-pill ${statusFilter === f.key ? 'active' : ''}`}
              onClick={() => setStatusFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="table-responsive" style={{ marginTop: '12px' }}>
        <table className="custom-table">
          <thead>
            <tr>
              <th>Batch ID</th>
              <th>Batch Number</th>
              <th>Product Name</th>
              <th>Total Quantity</th>
              <th>Completion Date</th>
              <th>Submitted By</th>
              <th>QC Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => {
              const latest = b.inspections?.[0];
              const completionDate = b.stages?.[0]?.endDate || b.productionPlan?.endDate || b.startDate;
              const formattedDate = completionDate ? new Date(completionDate).toLocaleDateString() : '—';
              const alreadyInspected = Boolean(latest);

              return (
                <tr key={b.batchId}>
                  <td><strong>#{b.batchId}</strong></td>
                  <td>{b.batchNumber}</td>
                  <td>{b.productionPlan?.product?.productName || 'Manufactured Shirts'}</td>
                  <td>{b.quantity} pcs</td>
                  <td>{formattedDate}</td>
                  <td>{b.productionPlan?.creator?.name || 'Production Supervisor'}</td>
                  <td>{renderStatusPill(b)}</td>
                  <td>
                    <div className="table-action-btns">
                      <button
                        type="button"
                        className="btn-table-action"
                        onClick={() => setModalState({ batch: b, mode: 'details' })}
                      >
                        Details
                      </button>
                      {!alreadyInspected && (
                        <>
                          <button
                            type="button"
                            className="qc-btn-approve"
                            disabled={submittingId === b.batchId}
                            onClick={() => handleApproveBatch(b)}
                          >
                            {submittingId === b.batchId ? 'Saving...' : 'Approve'}
                          </button>
                          <button
                            type="button"
                            className="qc-btn-reject"
                            disabled={submittingId === b.batchId}
                            onClick={() => setModalState({ batch: b, mode: 'reject' })}
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan="8">
                  <div className="empty-state">
                    <h4>No Matching Batches Found</h4>
                    <p>Completed batches from the Production Supervisor will appear here for verification.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="workspace-page">
      {/* Top Header (matches Image 2) */}
      <header className="workspace-header">
        <div className="workspace-header-inner">
          <div className="workspace-brand">
            <img
              src="/prabhat_logo.png"
              alt="Logo"
              style={{ height: '36px', width: 'auto', borderRadius: '4px' }}
            />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <strong style={{ fontSize: '1.05rem', color: 'var(--text)' }}>Prabhat Creations</strong>
                <span className="brand-badge">QUALITY CONTROL</span>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                Garment Manufacturing System &bull; Quality Inspection &amp; Rework
              </div>
            </div>
          </div>

          <div className="workspace-user-controls">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#f8fafc', padding: '4px 10px', borderRadius: '999px', border: '1px solid var(--border)' }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text)' }}>
                {user?.name || 'Quality Inspector'}
              </span>
              <span className="brand-badge" style={{ backgroundColor: '#556b2f', color: '#fff' }}>
                {user?.role || 'Quality Inspector'}
              </span>
            </div>
            <button
              type="button"
              className="btn-logout"
              onClick={() => {
                logout();
                navigate('/signin');
              }}
              title="Sign out"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Navigation Tabs (matches Image 2) */}
      <nav className="workspace-tabs-container">
        <div className="workspace-tabs">
          <button
            type="button"
            className={`workspace-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <span>Overview &amp; KPIs</span>
          </button>
          <button
            type="button"
            className={`workspace-tab-btn ${activeTab === 'pending' ? 'active' : ''}`}
            onClick={() => setActiveTab('pending')}
          >
            <span>Batches to Verify</span>
            <span className="tab-badge">{pendingVerificationCount}</span>
          </button>
          <button
            type="button"
            className={`workspace-tab-btn ${activeTab === 'reworks' ? 'active' : ''}`}
            onClick={() => setActiveTab('reworks')}
          >
            <span>Rework Queue</span>
            <span
              className="tab-badge"
              style={{
                backgroundColor: activeReworkCount > 0 ? '#fee2e2' : undefined,
                color: activeReworkCount > 0 ? '#991b1b' : undefined,
              }}
            >
              {reworks.length}
            </span>
          </button>
          <button
            type="button"
            className={`workspace-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            <span>Inspection History</span>
            <span className="tab-badge">{inspections.length}</span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="workspace-content">
        {loading && (
          <div style={{ textAlign: 'center', padding: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <span>Synchronizing quality control records with database...</span>
          </div>
        )}

        {notification && (
          <div className={`alert-box ${notification.type}`}>
            <span>{notification.message}</span>
            <button
              type="button"
              onClick={() => setNotification(null)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}
            >
              X
            </button>
          </div>
        )}

        <div className="view-header">
          <div className="view-title-group">
            <h2>Quality Control Overview &amp; Batch Verification</h2>
            <p>Verify manufactured shirts from the Production Supervisor, approve for Sales, or send defects for rework.</p>
          </div>
          <div className="view-actions-group">
            <button type="button" className="btn-logout" onClick={loadData} disabled={loading}>
              {loading ? 'Refreshing...' : 'Refresh Data'}
            </button>
          </div>
        </div>

        {/* KPI Cards (matches Image 2 stats-grid) */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue"></div>
            <div className="stat-info">
              <p>TOTAL COMPLETED BATCHES</p>
              <h3>{pendingBatches.length}</h3>
              <span>{pendingVerificationCount} awaiting QC</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon green"></div>
            <div className="stat-info">
              <p>ACCEPTED BATCHES</p>
              <h3>{acceptedCount}</h3>
              <span>Forwarded to Sales Manager</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon amber"></div>
            <div className="stat-info">
              <p>REJECTED BATCHES</p>
              <h3>{rejectedCount}</h3>
              <span>Sent back for rework</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon purple"></div>
            <div className="stat-info">
              <p>ACTIVE REWORK PIECES</p>
              <h3>{activeReworkCount}</h3>
              <span>In Production Supervisor queue</span>
            </div>
          </div>
        </div>

        {(activeTab === 'dashboard' || activeTab === 'pending') &&
          renderBatchTable(filteredBatches)}

        {activeTab === 'reworks' && (
          <div className="table-card">
            <div className="table-card-header">
              <div>
                <h3 className="table-card-title">Rework Queue (REWORK_REQUIRED)</h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Rejected batches sent back to the Production Supervisor with mandatory rejection reasons.
                </p>
              </div>
            </div>
            <div className="table-responsive">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Rework ID</th>
                    <th>Batch ID</th>
                    <th>Batch Number</th>
                    <th>Product Name</th>
                    <th>Total Qty</th>
                    <th>Defective Qty</th>
                    <th>Rejection Reason</th>
                    <th>Rework Status</th>
                  </tr>
                </thead>
                <tbody>
                  {reworks.map((r) => (
                    <tr key={r.reworkId}>
                      <td><strong>#{r.reworkId}</strong></td>
                      <td><strong>#{r.inspection?.batch?.batchId}</strong></td>
                      <td>{r.inspection?.batch?.batchNumber}</td>
                      <td>{r.inspection?.batch?.productionPlan?.product?.productName || 'Manufactured Shirts'}</td>
                      <td>{r.inspection?.batch?.quantity} pcs</td>
                      <td>{parseDefectiveQty(r.remarks || r.inspection?.remarks)}</td>
                      <td>{r.reworkReason}</td>
                      <td><span className="qc-status-pill rejected">{r.status}</span></td>
                    </tr>
                  ))}
                  {reworks.length === 0 && (
                    <tr>
                      <td colSpan="8">
                        <div className="empty-state">
                          <h4>No Batches in Rework Queue</h4>
                          <p>Rejected batches will appear here and in the Production Supervisor dashboard.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="table-card">
            <div className="table-card-header">
              <div>
                <h3 className="table-card-title">Inspection History</h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Complete audit log of all approved and rejected batches.
                </p>
              </div>
            </div>
            <div style={{ padding: '14px 20px 0' }}>
              <input
                type="text"
                className="qc-search-input"
                placeholder="Search inspection history by Batch ID, Number, Product, or Comment..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="table-responsive" style={{ marginTop: '12px' }}>
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Inspection ID</th>
                    <th>Batch ID</th>
                    <th>Batch Number</th>
                    <th>Product Name</th>
                    <th>Final QC Status</th>
                    <th>Defective Qty</th>
                    <th>Comment / Reason</th>
                    <th>Inspector</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInspections.map((ins) => (
                    <tr key={ins.inspectionId}>
                      <td><strong>#{ins.inspectionId}</strong></td>
                      <td><strong>#{ins.batch?.batchId}</strong></td>
                      <td>{ins.batch?.batchNumber}</td>
                      <td>{ins.batch?.productionPlan?.product?.productName || 'Manufactured Shirts'}</td>
                      <td>
                        <span
                          className={`qc-status-pill ${
                            ins.result === 'Accepted' ? 'approved' : 'rejected'
                          }`}
                        >
                          {ins.result === 'Accepted' ? 'QC Approved' : 'REWORK_REQUIRED'}
                        </span>
                      </td>
                      <td>{ins.result === 'Rejected' ? parseDefectiveQty(ins.remarks) : '0 pcs'}</td>
                      <td>{stripDefectivePrefix(ins.remarks)}</td>
                      <td>{ins.inspector?.name || 'Quality Inspector'}</td>
                    </tr>
                  ))}
                  {filteredInspections.length === 0 && (
                    <tr>
                      <td colSpan="8">
                        <div className="empty-state">
                          <h4>No Inspections Recorded</h4>
                          <p>Approved and rejected batches will appear in this log.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {modalState.batch && (
        <InspectBatchModal
          batch={modalState.batch}
          mode={modalState.mode}
          onClose={() => setModalState({ batch: null, mode: 'reject' })}
          onSuccess={(msg) => {
            showNotification('success', msg);
            loadData();
          }}
        />
      )}
    </div>
  );
}
