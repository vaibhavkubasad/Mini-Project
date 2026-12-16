import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import '../Phase1/workspace.css';

export default function SalesWorkspace() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [approvedBatches, setApprovedBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.qc.listInspections().catch(() => ({ data: [] }));
      const approved = (res.data || []).filter((ins) => ins.result === 'Accepted');
      setApprovedBatches(approved);
    } catch (err) {
      setNotification({ type: 'error', message: `Error loading approved batches: ${err.message}` });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalApprovedPieces = approvedBatches.reduce(
    (sum, ins) => sum + (ins.batch?.quantity || 0),
    0
  );

  return (
    <div className="workspace-page">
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
                <span className="brand-badge" style={{ backgroundColor: '#dbeafe', color: '#1e40af' }}>
                  Sales Manager Portal
                </span>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                QC Approved Finished Goods &amp; Dispatch Readiness
              </div>
            </div>
          </div>

          <div className="workspace-user-controls">
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text)' }}>
                {user?.name || 'Sales Manager'}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{user?.role || 'Sales Manager'}</div>
            </div>
            <button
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

      <nav className="workspace-tabs-container">
        <div className="workspace-tabs">
          <button className="workspace-tab-btn active">
            <span>QC Approved Batches</span>
            <span className="tab-badge">{approvedBatches.length}</span>
          </button>
        </div>
      </nav>

      <main className="workspace-content">
        {loading && (
          <div style={{ textAlign: 'center', padding: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <span>Synchronizing QC approved stock with database...</span>
          </div>
        )}

        {notification && (
          <div className={`alert-box ${notification.type}`}>
            <span>{notification.message}</span>
            <button
              onClick={() => setNotification(null)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}
            >
              X
            </button>
          </div>
        )}

        <div className="view-header">
          <div className="view-title-group">
            <h2>Sales &amp; Dispatch — QC Approved Goods</h2>
            <p>Manufactured batches approved by Quality Control and ready for customer dispatch.</p>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon green"></div>
            <div className="stat-info">
              <p>QC Approved Batches</p>
              <h3>{approvedBatches.length}</h3>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon blue"></div>
            <div className="stat-info">
              <p>Total Ready Pieces</p>
              <h3>{totalApprovedPieces}</h3>
            </div>
          </div>
        </div>

        <div className="table-card">
          <div className="table-card-header">
            <div>
              <h3 className="table-card-title">QC Approved Batches Ready for Sales</h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Automatically forwarded from the Quality Control Dashboard upon approval.
              </p>
            </div>
          </div>
          <div className="table-responsive">
            <table className="custom-table">
                <thead>
                  <tr>
                    <th>Batch ID</th>
                    <th>Batch Number</th>
                    <th>Product Name</th>
                    <th>Quantity</th>
                    <th>QC Status</th>
                    <th>Inspected By</th>
                    <th>QC Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {approvedBatches.map((ins) => (
                    <tr key={ins.inspectionId}>
                      <td><strong>#{ins.batch?.batchId}</strong></td>
                      <td>{ins.batch?.batchNumber}</td>
                      <td>{ins.batch?.productionPlan?.product?.productName || 'Manufactured Shirts'}</td>
                      <td>{ins.batch?.quantity} pcs</td>
                      <td>
                        <span className="status-badge" style={{ backgroundColor: '#dcfce7', color: '#166534' }}>
                          QC Approved
                        </span>
                      </td>
                      <td>{ins.inspector?.name || 'Quality Inspector'}</td>
                      <td>{ins.remarks || '—'}</td>
                    </tr>
                  ))}
                  {approvedBatches.length === 0 && (
                    <tr>
                      <td colSpan="7">
                        <div className="empty-state">
                          <h4>No QC Approved Batches Yet</h4>
                          <p>Batches approved by the Quality Inspector will appear here automatically.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
          </div>
        </div>
      </main>
    </div>
  );
}
