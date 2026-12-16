import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import '../Phase1/workspace.css';
import './sales.css';

export default function SalesWorkspace() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('plans');
  const [plans, setPlans] = useState([]);
  const [approvedBatches, setApprovedBatches] = useState([]);
  const [dispatches, setDispatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Dispatch Form State
  const [batchLookupId, setBatchLookupId] = useState('');
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [formState, setFormState] = useState({
    customerName: '',
    address: '',
    transportDetails: '',
    quantity: '',
  });
  const [submittingDispatch, setSubmittingDispatch] = useState(false);

  // Notification Banner
  const [notification, setNotification] = useState(null);

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr));
    }, 6000);
  };

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [plansRes, approvedRes, dispatchRes] = await Promise.all([
        api.productionPlans.list().catch(() => ({ data: [] })),
        api.sales.listApprovedBatches().catch(() => ({ data: [] })),
        api.sales.listDispatches().catch(() => ({ data: [] })),
      ]);

      setPlans(plansRes.data || []);
      const approvedList = approvedRes.data || [];
      setApprovedBatches(approvedList);
      setDispatches(dispatchRes.data || []);

      // Keep selectedBatch synced if already chosen
      setSelectedBatch((prev) => {
        if (!prev) return null;
        return approvedList.find((b) => b.batchId === prev.batchId) || prev;
      });
    } catch (err) {
      if (!silent) showNotification('error', `Error loading sales data: ${err.message}`);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => loadData(true), 5000);
    return () => clearInterval(interval);
  }, [loadData]);

  // Confirm Production Plan Completed
  const handleConfirmPlanCompletion = async (plan) => {
    try {
      await api.productionPlans.confirmCompletion(plan.planId);
      showNotification(
        'success',
        `Production Plan #${plan.planId} (${plan.product?.productName || 'Garments'}) updated to COMPLETED and reflected on General Manager portal.`
      );
      loadData();
    } catch (err) {
      showNotification('error', err.message);
    }
  };

  // Select a QC-approved batch to open in the Delivery Form
  const handlePrepareDelivery = (batch) => {
    setBatchLookupId(String(batch.batchId));
    setSelectedBatch(batch);
    setLookupError('');
    setFormState({
      customerName: '',
      address: '',
      transportDetails: '',
      quantity: batch.availableQuantity > 0 ? String(batch.availableQuantity) : '',
    });
    setActiveTab('dispatch-form');
  };

  // Lookup Batch by Batch ID (from input or dropdown)
  const handleLookupBatch = async (idValue) => {
    const raw = (idValue ?? batchLookupId).trim();
    if (!raw) {
      setSelectedBatch(null);
      setLookupError('');
      return;
    }

    const numericId = parseInt(raw, 10);
    if (isNaN(numericId) || numericId <= 0) {
      setSelectedBatch(null);
      setLookupError('Enter a valid numeric Batch ID.');
      return;
    }

    const localMatch = approvedBatches.find((b) => b.batchId === numericId);
    if (localMatch) {
      setSelectedBatch(localMatch);
      setLookupError('');
      setFormState((prev) => ({
        ...prev,
        quantity: localMatch.availableQuantity > 0 ? String(localMatch.availableQuantity) : '',
      }));
      return;
    }

    try {
      const res = await api.sales.getApprovedBatchById(numericId);
      setSelectedBatch(res.data);
      setLookupError('');
      setFormState((prev) => ({
        ...prev,
        quantity: res.data?.availableQuantity > 0 ? String(res.data.availableQuantity) : '',
      }));
    } catch (err) {
      setSelectedBatch(null);
      setLookupError(err.message || `Batch #${numericId} not found or not QC-approved.`);
    }
  };

  // Submit Wholesale Delivery Form ("Deliver" button)
  const handleDeliverSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBatch) {
      setLookupError('Please select or load a valid QC-approved Batch ID first.');
      return;
    }

    const qty = parseInt(formState.quantity, 10);
    if (!qty || qty <= 0) {
      showNotification('error', 'Confirmed quantity must be greater than 0.');
      return;
    }

    if (qty > selectedBatch.availableQuantity) {
      showNotification(
        'error',
        `Confirmed quantity (${qty}) exceeds available approved quantity (${selectedBatch.availableQuantity}).`
      );
      return;
    }

    setSubmittingDispatch(true);
    try {
      const res = await api.sales.createDispatch({
        batchId: selectedBatch.batchId,
        customerName: formState.customerName.trim(),
        address: formState.address.trim(),
        transportDetails: formState.transportDetails.trim(),
        quantity: qty,
      });

      showNotification(
        'success',
        res.message ||
          `Batch #${selectedBatch.batchId} dispatched to ${formState.customerName.trim()} — Status: OUT_FOR_DELIVERY.`
      );

      setFormState({ customerName: '', address: '', transportDetails: '', quantity: '' });
      setBatchLookupId('');
      setSelectedBatch(null);
      await loadData();
      setActiveTab('dispatches');
    } catch (err) {
      showNotification('error', err.message);
    } finally {
      setSubmittingDispatch(false);
    }
  };

  const handleMarkDelivered = async (dispatchId) => {
    try {
      await api.sales.updateDispatchStatus(dispatchId, 'DELIVERED');
      showNotification('success', `Dispatch #${dispatchId} marked as DELIVERED.`);
      loadData();
    } catch (err) {
      showNotification('error', err.message);
    }
  };

  // Metrics
  const isPlanCompleted = (p) => p.status?.toUpperCase() === 'COMPLETED';
  const isOutForDelivery = (d) =>
    d.status === 'OUT_FOR_DELIVERY' || d.status === 'Out for Delivery';
  const isDelivered = (d) => d.status === 'DELIVERED' || d.status === 'Delivered';

  const pendingPlansCount = plans.filter((p) => !isPlanCompleted(p)).length;
  const completedPlansCount = plans.filter(isPlanCompleted).length;
  const readyUnitsTotal = approvedBatches.reduce((sum, b) => sum + (b.availableQuantity || 0), 0);
  const outForDeliveryCount = dispatches.filter(isOutForDelivery).length;

  return (
    <div className="workspace-page">
      {/* Header */}
      <header className="workspace-header">
        <div className="workspace-header-inner">
          <div className="workspace-brand">
            <img
              src="/prabhat_logo.png"
              alt="Prabhat Creations"
              style={{ width: '36px', height: '36px', borderRadius: '8px', objectFit: 'contain' }}
            />
            <div>
              <span style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text)', letterSpacing: '0.3px' }}>
                PRABHAT CREATIONS
              </span>
              <span className="brand-badge" style={{ marginLeft: '10px' }}>
                Sales & Wholesale Dispatch
              </span>
            </div>
          </div>

          <div className="workspace-user-bar">
            <div className="sales-badge-pill">
              <span style={{ fontWeight: 600, color: 'var(--text)' }}>{user?.name || 'Sales Manager'}</span>
              <span className="sales-role-tag">{user?.role || 'Sales Manager'}</span>
            </div>
            <button className="btn-secondary-action" style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }} onClick={loadData}>
              Refresh
            </button>
            <button
              className="btn-logout"
              onClick={() => {
                logout();
                navigate('/');
              }}
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <nav className="workspace-tabs-container">
        <div className="workspace-tabs">
          <button
            className={`workspace-tab-btn ${activeTab === 'plans' ? 'active' : ''}`}
            onClick={() => setActiveTab('plans')}
          >
            <span>Production Plans</span>
            <span className="tab-badge">{plans.length}</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'approved' ? 'active' : ''}`}
            onClick={() => setActiveTab('approved')}
          >
            <span>QC Approved Batches</span>
            <span className="tab-badge">{approvedBatches.length}</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'dispatch-form' ? 'active' : ''}`}
            onClick={() => setActiveTab('dispatch-form')}
          >
            <span>Wholesale Delivery Form</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'dispatches' ? 'active' : ''}`}
            onClick={() => setActiveTab('dispatches')}
          >
            <span>Out for Delivery & Dispatches</span>
            <span className="tab-badge">{dispatches.length}</span>
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="workspace-content">
        {loading && (
          <div style={{ textAlign: 'center', padding: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <span>Synchronizing production plans, QC batches & dispatches...</span>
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

        {/* KPI Cards */}
        <div className="stats-grid" style={{ marginBottom: '1.75rem' }}>
          <div className="stat-card">
            <div className="stat-icon amber"></div>
            <div className="stat-info">
              <p>Active Production Plans</p>
              <h3>{pendingPlansCount}</h3>
              <span>Awaiting completion confirmation</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon green"></div>
            <div className="stat-info">
              <p>Confirmed Completed</p>
              <h3>{completedPlansCount}</h3>
              <span>Production plans verified done</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon blue"></div>
            <div className="stat-info">
              <p>QC Approved Units Ready</p>
              <h3>{readyUnitsTotal}</h3>
              <span>Across {approvedBatches.length} approved batch(es)</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon olive"></div>
            <div className="stat-info">
              <p>Out for Delivery</p>
              <h3>{outForDeliveryCount}</h3>
              <span>Active wholesale shipments</span>
            </div>
          </div>
        </div>

        {/* =====================================================================
            TAB 1: PRODUCTION PLANS (Auto-reflected from General Manager)
           ===================================================================== */}
        {activeTab === 'plans' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Production Plans from General Manager</h2>
                <p>
                  Every production plan created by the General Manager appears here automatically. Confirm once production is completed.
                </p>
              </div>
            </div>

            <div className="table-card">
              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Plan ID</th>
                      <th>Product</th>
                      <th>Target Quantity</th>
                      <th>Start Date</th>
                      <th>End Date</th>
                      <th>Batches</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plans.map((p) => {
                      const completed = isPlanCompleted(p);
                      const canConfirm = !completed && Boolean(p.allBatchesQCApproved);
                      const approvedCount = p.qcApprovedBatchesCount ?? 0;
                      const totalBatches = p.totalBatchesCount ?? (p.batches?.length || 0);

                      return (
                        <tr key={p.planId}>
                          <td><strong>#{p.planId}</strong></td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{p.product?.productName || 'N/A'}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              Category: {p.product?.category || '-'}
                            </div>
                          </td>
                          <td><strong>{p.targetQuantity} units</strong></td>
                          <td>{p.startDate ? new Date(p.startDate).toLocaleDateString() : 'N/A'}</td>
                          <td>{p.endDate ? new Date(p.endDate).toLocaleDateString() : 'Open'}</td>
                          <td>
                            {p.batches && p.batches.length > 0 ? (
                              <div>
                                <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                                  {totalBatches} batch(es) ({p.batches.reduce((s, b) => s + (b.quantity || 0), 0)} units)
                                </div>
                                <div
                                  style={{
                                    fontSize: '0.74rem',
                                    fontWeight: 600,
                                    color: p.allBatchesQCApproved ? '#15803d' : '#b45309',
                                  }}
                                >
                                  {approvedCount}/{totalBatches} QC Approved
                                </div>
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                No batches yet
                              </span>
                            )}
                          </td>
                          <td>
                            <span
                              className={`badge-status ${
                                completed
                                  ? 'verified'
                                  : p.status === 'In Production'
                                  ? 'in-production'
                                  : 'ordered'
                              }`}
                            >
                              {p.status}
                            </span>
                          </td>
                          <td>
                            {completed ? (
                              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#15803d' }}>
                                Confirmed COMPLETED
                              </span>
                            ) : (
                              <div>
                                <button
                                  className="btn-primary-action"
                                  style={{
                                    padding: '0.4rem 0.85rem',
                                    fontSize: '0.8rem',
                                    opacity: canConfirm ? 1 : 0.5,
                                    cursor: canConfirm ? 'pointer' : 'not-allowed',
                                  }}
                                  disabled={!canConfirm}
                                  title={
                                    canConfirm
                                      ? 'Confirm all batches passed QC and mark plan COMPLETED'
                                      : 'Enabled only when all batches under this plan pass QC approval'
                                  }
                                  onClick={() => handleConfirmPlanCompletion(p)}
                                >
                                  Confirm Production Completed
                                </button>
                                {!canConfirm && (
                                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                                    {totalBatches === 0
                                      ? 'Awaiting batch creation'
                                      : 'Awaiting QC approval on all batches'}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}

                    {plans.length === 0 && (
                      <tr>
                        <td colSpan="8">
                          <div className="empty-state">
                            <h4>No Production Plans Yet</h4>
                            <p>Production plans created by the General Manager will appear here automatically.</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =====================================================================
            TAB 2: QC APPROVED BATCHES
           ===================================================================== */}
        {activeTab === 'approved' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>QC-Approved Batches</h2>
                <p>
                  Batch details sent by Quality Control. Select any batch to fill wholesale shop details and dispatch.
                </p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-primary-action"
                  onClick={() => setActiveTab('dispatch-form')}
                >
                  Open Delivery Form by Batch ID
                </button>
              </div>
            </div>

            <div className="table-card">
              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Batch ID</th>
                      <th>Batch #</th>
                      <th>Product & Plan</th>
                      <th>QC Inspection</th>
                      <th>Approved Qty</th>
                      <th>Available Qty</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {approvedBatches.map((b) => (
                      <tr key={b.batchId}>
                        <td><strong>#{b.batchId}</strong></td>
                        <td><strong>{b.batchNumber}</strong></td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{b.product?.productName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Plan #{b.planId} &bull; {b.product?.category}
                          </div>
                        </td>
                        <td>
                          <span className="badge-status verified">
                            {b.inspection?.result || 'Approved'}
                          </span>
                          {b.inspection?.remarks && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                              {b.inspection.remarks}
                            </div>
                          )}
                        </td>
                        <td><strong>{b.approvedQuantity} units</strong></td>
                        <td>
                          <strong style={{ color: b.availableQuantity > 0 ? '#15803d' : 'var(--text-muted)' }}>
                            {b.availableQuantity} units
                          </strong>
                        </td>
                        <td>
                          {b.availableQuantity > 0 ? (
                            <button
                              className="btn-primary-action"
                              style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                              onClick={() => handlePrepareDelivery(b)}
                            >
                              Fill Delivery Form
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1d4ed8' }}>
                              Fully Dispatched
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}

                    {approvedBatches.length === 0 && (
                      <tr>
                        <td colSpan="7">
                          <div className="empty-state">
                            <h4>No QC-Approved Batches Received Yet</h4>
                            <p>Once Quality Control approves a batch and sends the details, it will appear here.</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =====================================================================
            TAB 3: WHOLESALE DELIVERY FORM (Based on Batch ID)
           ===================================================================== */}
        {activeTab === 'dispatch-form' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Wholesale Shop Dispatch Form</h2>
                <p>
                  Enter or select a QC-approved Batch ID, review batch details, enter wholesale shop details & confirmed quantity, and click Deliver.
                </p>
              </div>
            </div>

            <div className="dispatch-grid">
              {/* Left: Batch ID Lookup & Batch Details */}
              <div className="batch-summary-card">
                <h3>1. Batch Selection & QC Details</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                  Select a QC-approved batch or enter a Batch ID directly.
                </p>

                <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                  <label className="form-label">Select QC-Approved Batch</label>
                  <select
                    className="form-input"
                    value={selectedBatch ? String(selectedBatch.batchId) : ''}
                    onChange={(e) => {
                      setBatchLookupId(e.target.value);
                      handleLookupBatch(e.target.value);
                    }}
                  >
                    <option value="">-- Choose a QC-Approved Batch --</option>
                    {approvedBatches.map((b) => (
                      <option key={b.batchId} value={b.batchId}>
                        Batch #{b.batchId} ({b.batchNumber}) — {b.product?.productName} ({b.availableQuantity} avail.)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Or Enter Batch ID</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="number"
                      min="1"
                      className="form-input"
                      placeholder="e.g. 1"
                      value={batchLookupId}
                      onChange={(e) => setBatchLookupId(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-secondary-action"
                      onClick={() => handleLookupBatch(batchLookupId)}
                    >
                      Load Batch
                    </button>
                  </div>
                  {lookupError && (
                    <div style={{ color: '#dc2626', fontSize: '0.8rem', marginTop: '6px', fontWeight: 600 }}>
                      {lookupError}
                    </div>
                  )}
                </div>

                {selectedBatch && (
                  <div className="batch-detail-list">
                    <div className="batch-detail-item">
                      <label>Batch ID / Number</label>
                      <span>#{selectedBatch.batchId} ({selectedBatch.batchNumber})</span>
                    </div>
                    <div className="batch-detail-item">
                      <label>Product</label>
                      <span>{selectedBatch.product?.productName}</span>
                    </div>
                    <div className="batch-detail-item">
                      <label>Production Plan</label>
                      <span>Plan #{selectedBatch.planId}</span>
                    </div>
                    <div className="batch-detail-item">
                      <label>QC Status</label>
                      <span style={{ color: '#15803d' }}>{selectedBatch.inspection?.result || 'Approved'}</span>
                    </div>
                    <div className="batch-detail-item">
                      <label>Total Approved Qty</label>
                      <span>{selectedBatch.approvedQuantity} {selectedBatch.product?.unit || 'units'}</span>
                    </div>
                    <div className="batch-detail-item">
                      <label>Available to Deliver</label>
                      <span style={{ color: selectedBatch.availableQuantity > 0 ? '#15803d' : '#dc2626' }}>
                        {selectedBatch.availableQuantity} {selectedBatch.product?.unit || 'units'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Wholesale Shop Details & Deliver Action */}
              <div className="dispatch-form-card">
                <h3>2. Wholesale Shop Details & Confirmation</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.15rem' }}>
                  Clicking Deliver will update the status to <strong>OUT_FOR_DELIVERY</strong> and reflect it on the General Manager portal.
                </p>

                <form onSubmit={handleDeliverSubmit}>
                  <div className="form-group">
                    <label className="form-label">Wholesale Shop Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Metro Apparel Wholesale Mart"
                      value={formState.customerName}
                      onChange={(e) => setFormState({ ...formState, customerName: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Wholesale Shop Address *</label>
                    <textarea
                      className="form-input"
                      rows={3}
                      placeholder="Shop No., Market / Street, City, PIN Code"
                      value={formState.address}
                      onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Transport / Vehicle / Contact Details</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Truck KA-01-AB-1234 • Driver: Ramesh (+91 98xxxxxx)"
                      value={formState.transportDetails}
                      onChange={(e) => setFormState({ ...formState, transportDetails: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Confirm Quantity * {selectedBatch ? `(Max: ${selectedBatch.availableQuantity})` : ''}
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={selectedBatch?.availableQuantity || undefined}
                      className="form-input"
                      placeholder="Enter confirmed quantity to deliver"
                      value={formState.quantity}
                      onChange={(e) => setFormState({ ...formState, quantity: e.target.value })}
                      required
                    />
                  </div>

                  <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button
                      type="submit"
                      className="btn-primary-action"
                      disabled={submittingDispatch || !selectedBatch || selectedBatch.availableQuantity <= 0}
                    >
                      {submittingDispatch ? 'Updating Status...' : 'Deliver'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* =====================================================================
            TAB 4: OUT FOR DELIVERY & DISPATCHES
           ===================================================================== */}
        {activeTab === 'dispatches' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Wholesale Deliveries & Dispatch Tracker</h2>
                <p>All dispatches are synchronized in real time with the General Manager portal.</p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-primary-action"
                  onClick={() => setActiveTab('dispatch-form')}
                >
                  + New Wholesale Delivery
                </button>
              </div>
            </div>

            <div className="table-card">
              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Dispatch ID</th>
                      <th>Batch ID / #</th>
                      <th>Product</th>
                      <th>Wholesale Shop</th>
                      <th>Address</th>
                      <th>Transport Details</th>
                      <th>Confirmed Qty</th>
                      <th>Dispatch Date</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dispatches.map((d) => (
                      <tr key={d.dispatchId}>
                        <td><strong>#{d.dispatchId}</strong></td>
                        <td>
                          <strong>#{d.stock?.batch?.batchId}</strong>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {d.stock?.batch?.batchNumber}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{d.stock?.product?.productName || 'N/A'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Plan #{d.stock?.batch?.planId}
                          </div>
                        </td>
                        <td><strong>{d.customerName}</strong></td>
                        <td style={{ maxWidth: '220px', fontSize: '0.84rem' }}>{d.address}</td>
                        <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          {d.transportDetails || 'Standard Carrier'}
                        </td>
                        <td><strong>{d.quantity} units</strong></td>
                        <td>{d.dispatchDate ? new Date(d.dispatchDate).toLocaleDateString() : 'Today'}</td>
                        <td>
                          <span
                            className={
                              isDelivered(d) ? 'badge-delivered' : 'badge-out-for-delivery'
                            }
                          >
                            {d.status}
                          </span>
                        </td>
                        <td>
                          {isOutForDelivery(d) ? (
                            <button
                              className="btn-table-action"
                              onClick={() => handleMarkDelivered(d.dispatchId)}
                            >
                              Mark Delivered
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: '#15803d', fontWeight: 600 }}>
                              Completed
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}

                    {dispatches.length === 0 && (
                      <tr>
                        <td colSpan="10">
                          <div className="empty-state">
                            <h4>No Dispatches Recorded Yet</h4>
                            <p>Select a QC-approved batch and submit the delivery form to mark it Out for Delivery.</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
