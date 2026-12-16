import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import '../Phase1/workspace.css';
import './supervisor.css';

import CreateBatchModal from './CreateBatchModal';
import UpdateStageModal from './UpdateStageModal';
import RecordProgressModal from './RecordProgressModal';

export default function SupervisorWorkspace() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [batchSearchQuery, setBatchSearchQuery] = useState('');
  const [activeQueueStage, setActiveQueueStage] = useState('Cutting');

  // Data states
  const [plans, setPlans] = useState([]);
  const [batches, setBatches] = useState([]);
  const [queueItems, setQueueItems] = useState([]);
  const [reworks, setReworks] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [modalOpen, setModalOpen] = useState({
    createBatch: false,
    selectedPlanId: null,
    updateStage: null, // holds batch object
    recordProgress: null, // holds batch object
  });

  // Notification Banner
  const [notification, setNotification] = useState(null);

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr));
    }, 6000);
  };

  // Load plans, batches, and current queue
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [plansRes, batchesRes, reworksRes, inspRes] = await Promise.all([
        api.productionPlans.list().catch(() => ({ data: [] })),
        api.batches.list().catch(() => ({ data: [] })),
        api.qc.listReworks().catch(() => ({ data: [] })),
        api.qc.listInspections().catch(() => ({ data: [] })),
      ]);

      setPlans(plansRes.data || []);
      setBatches(batchesRes.data || []);
      setReworks(reworksRes.data || []);
      setInspections(inspRes.data || []);

      // Load queue for currently selected workstation
      const queueRes = await api.stages.getQueue(activeQueueStage).catch(() => ({ data: [] }));
      setQueueItems(queueRes.data || []);
    } catch (err) {
      showNotification('error', `Error loading production data: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [activeQueueStage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Offer Next Batch
  const handleOfferNextBatch = async (stageName) => {
    try {
      const res = await api.stages.offerNextBatch(stageName);
      if (res.data?.allocated) {
        showNotification(
          'success',
          res.data.message || `Next eligible batch allocated to stage '${stageName}'.`
        );
      } else {
        showNotification(
          'info',
          res.data?.message || `No eligible batches waiting in queue for '${stageName}'.`
        );
      }
      loadData();
    } catch (err) {
      showNotification('error', err.message);
    }
  };

  // Switch Workstation Queue
  const handleQueueStageChange = async (stName) => {
    setActiveQueueStage(stName);
    try {
      const res = await api.stages.getQueue(stName);
      setQueueItems(res.data || []);
    } catch (err) {
      showNotification('error', err.message);
    }
  };

  // Metrics
  const totalBatches = batches.length;
  const inProductionCount = batches.filter((b) => b.status === 'In Production').length;
  const completedCount = batches.filter((b) => b.status === 'Completed').length;
  const totalUnitsOnFloor = batches.reduce((sum, b) => sum + (b.quantity || 0), 0);

  // Stage Breakdown
  const cuttingBatches = batches.filter((b) => b.currentStage === 'Cutting');
  const stitchingBatches = batches.filter((b) => b.currentStage === 'Stitching');
  const embroideryBatches = batches.filter((b) => b.currentStage === 'Embroidery');
  const finishingBatches = batches.filter((b) => b.currentStage === 'Finishing');

  // Filter batches by stage and batch number/ID search
  const normalizedBatchQuery = batchSearchQuery.trim().toLowerCase();
  const normalizedIdQuery = normalizedBatchQuery.startsWith('#')
    ? normalizedBatchQuery.slice(1)
    : normalizedBatchQuery;

  const filteredBatches = batches.filter((b) => {
    const matchesStage =
      stageFilter === 'ALL'
        ? true
        : stageFilter === 'COMPLETED'
        ? b.status === 'Completed'
        : b.currentStage?.toUpperCase() === stageFilter;

    if (!matchesStage) return false;
    if (!normalizedBatchQuery) return true;

    const batchNumberMatch = (b.batchNumber || '').toLowerCase().includes(normalizedBatchQuery);
    const batchIdMatch = normalizedIdQuery !== '' && String(b.batchId).includes(normalizedIdQuery);
    return batchNumberMatch || batchIdMatch;
  });

  return (
    <div className="workspace-page">
      {/* Top Header */}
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
                <span className="brand-badge" style={{ backgroundColor: '#e0f2fe', color: '#0369a1' }}>
                  Production Floor
                </span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Production Supervisor &bull; Batch Execution, Stage Tracking &amp; Processed Output
              </div>
            </div>
          </div>

          <div className="workspace-user-bar">
            <div className="supervisor-badge-pill">
              <span><strong>{user?.name || 'Production Supervisor'}</strong></span>
              <span className="supervisor-role-tag">Supervisor</span>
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

      {/* Navigation Tabs */}
      <nav className="workspace-tabs-container">
        <div className="workspace-tabs">
          <button
            className={`workspace-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <span>Floor Overview &amp; Output</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'plans' ? 'active' : ''}`}
            onClick={() => setActiveTab('plans')}
          >
            <span>Master Plans (from GM)</span>
            <span className="tab-badge">{plans.length}</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'batches' ? 'active' : ''}`}
            onClick={() => setActiveTab('batches')}
          >
            <span>Active Batches &amp; Stages</span>
            <span className="tab-badge">{batches.length}</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'queues' ? 'active' : ''}`}
            onClick={() => setActiveTab('queues')}
          >
            <span>Workstation Queues</span>
            <span className="tab-badge">{queueItems.length}</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'reworks' ? 'active' : ''}`}
            onClick={() => setActiveTab('reworks')}
          >
            <span>QC Rework Queue</span>
            <span className="tab-badge" style={{ backgroundColor: reworks.length > 0 ? '#fee2e2' : undefined, color: reworks.length > 0 ? '#991b1b' : undefined }}>
              {reworks.length}
            </span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="workspace-content">
        {loading && (
          <div style={{ textAlign: 'center', padding: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <span>Synchronizing floor records with database...</span>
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

        {/* =========================================================================
            TAB 1: FLOOR OVERVIEW & LIVE OUTPUT
           ========================================================================= */}
        {activeTab === 'overview' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Shop Floor Supervision &amp; Production Throughput</h2>
                <p>Track live garment throughput across workstations and report finished goods to the General Manager.</p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-primary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createBatch: true, selectedPlanId: null })}
                >
                  + Generate New Batch
                </button>
              </div>
            </div>

            {/* KPI Matrix */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon blue"></div>
                <div className="stat-info">
                  <p>Master Plans (from GM)</p>
                  <h3>{plans.length}</h3>
                  <span>Scheduled by General Manager</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon amber"></div>
                <div className="stat-info">
                  <p>In-Production Batches</p>
                  <h3>{inProductionCount}</h3>
                  <span>Actively processing on floor</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon green"></div>
                <div className="stat-info">
                  <p>Processed Units on Floor</p>
                  <h3>{totalUnitsOnFloor}</h3>
                  <span>Garments across {totalBatches} batches</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon olive"></div>
                <div className="stat-info">
                  <p>Ready for Quality Inspection</p>
                  <h3>{completedCount}</h3>
                  <span>Finishing completed &bull; Ready for QC</span>
                </div>
              </div>
            </div>

            {/* Stage Pipeline Strip */}
            <div className="table-card-header" style={{ marginBottom: '1rem', background: 'transparent', padding: '0' }}>
              <span className="table-card-title">Live Workstation Pipeline Breakdown</span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Real-time count of batches at each manufacturing station
              </span>
            </div>

            <div className="stage-pipeline-strip">
              <div className="stage-pipeline-card cutting">
                <div className="stage-pipeline-header">
                  <span className="stage-pipeline-title">1. Cutting Station</span>
                  <span className="stage-pipeline-icon"></span>
                </div>
                <div className="stage-pipeline-val">{cuttingBatches.length}</div>
                <div className="stage-pipeline-desc">
                  {cuttingBatches.reduce((sum, b) => sum + b.quantity, 0)} units cutting/layering
                </div>
              </div>

              <div className="stage-pipeline-card stitching">
                <div className="stage-pipeline-header">
                  <span className="stage-pipeline-title">2. Stitching Lines</span>
                  <span className="stage-pipeline-icon"></span>
                </div>
                <div className="stage-pipeline-val">{stitchingBatches.length}</div>
                <div className="stage-pipeline-desc">
                  {stitchingBatches.reduce((sum, b) => sum + b.quantity, 0)} units assembly &amp; sewing
                </div>
              </div>

              <div className="stage-pipeline-card embroidery">
                <div className="stage-pipeline-header">
                  <span className="stage-pipeline-title">3. Embroidery Unit</span>
                  <span className="stage-pipeline-icon"></span>
                </div>
                <div className="stage-pipeline-val">{embroideryBatches.length}</div>
                <div className="stage-pipeline-desc">
                  {embroideryBatches.reduce((sum, b) => sum + b.quantity, 0)} units detailing &amp; logos
                </div>
              </div>

              <div className="stage-pipeline-card finishing">
                <div className="stage-pipeline-header">
                  <span className="stage-pipeline-title">4. Finishing &amp; Pressing</span>
                  <span className="stage-pipeline-icon"></span>
                </div>
                <div className="stage-pipeline-val">{finishingBatches.length}</div>
                <div className="stage-pipeline-desc">
                  {finishingBatches.reduce((sum, b) => sum + b.quantity, 0)} units steam ironing &amp; trims
                </div>
              </div>

              <div className="stage-pipeline-card completed">
                <div className="stage-pipeline-header">
                  <span className="stage-pipeline-title">5. Ready for QC</span>
                  <span className="stage-pipeline-icon"></span>
                </div>
                <div className="stage-pipeline-val">{completedCount}</div>
                <div className="stage-pipeline-desc">
                  Batches ready for Quality Assurance inspection
                </div>
              </div>
            </div>

            {/* Quick Batches Overview Table */}
            <div className="table-card">
              <div className="table-card-header">
                <span className="table-card-title">Recent Shop Floor Batches</span>
                <button className="btn-table-action" onClick={() => setActiveTab('batches')}>
                  View All Batches &rarr;
                </button>
              </div>
              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Batch Number</th>
                      <th>Product</th>
                      <th>Quantity</th>
                      <th>Current Station</th>
                      <th>Stages Progress</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batches.slice(0, 5).map((b) => (
                      <tr key={b.batchId}>
                        <td><strong>{b.batchNumber}</strong></td>
                        <td>{b.productionPlan?.product?.productName || 'Garment'}</td>
                        <td><strong>{b.quantity}</strong> units</td>
                        <td>
                          <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
                            {b.currentStage || 'Cutting'}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontSize: '0.8rem', fontWeight: 600, marginBottom: '2px' }}>
                            {b.progress?.completedStages || 0} of 4 stages completed ({b.progress?.progressPercent || 0}%)
                          </div>
                          <div className="progress-bar-container">
                            <div
                              className="progress-bar-fill"
                              style={{ width: `${b.progress?.progressPercent || 0}%` }}
                            ></div>
                          </div>
                        </td>
                        <td>
                          <span
                            className={`badge-status ${
                              b.status === 'Completed'
                                ? 'verified'
                                : b.status === 'In Production'
                                ? 'ordered'
                                : 'pending'
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                        <td>
                          <div className="table-action-btns">
                            <button
                              className="btn-table-action primary"
                              onClick={() => setModalOpen({ ...modalOpen, updateStage: b })}
                            >
                              Supervise Stage
                            </button>
                            <button
                              className="btn-table-action"
                              onClick={() => setModalOpen({ ...modalOpen, recordProgress: b })}
                            >
                              Log Output
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {batches.length === 0 && (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                          No batches on the floor yet. Click "+ Generate New Batch" to turn a GM plan into floor batches.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: MASTER PLANS (from General Manager)
           ========================================================================= */}
        {activeTab === 'plans' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Master Production Plans (from General Manager)</h2>
                <p>Authorized plans with verified materials. Generate batches to dispatch work to floor stations.</p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-primary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createBatch: true, selectedPlanId: null })}
                >
                  + Generate Production Batch
                </button>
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
                      <th>Allocated / Capacity</th>
                      <th>Start &bull; End Dates</th>
                      <th>Status</th>
                      <th>Created By</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plans.map((p) => {
                      const totalAllocated =
                        p.batches?.reduce((sum, b) => sum + b.quantity, 0) || 0;
                      const remaining = Math.max(0, p.targetQuantity - totalAllocated);
                      return (
                        <tr key={p.planId}>
                          <td><strong>#{p.planId}</strong></td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{p.product?.productName}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              Category: {p.product?.category}
                            </div>
                          </td>
                          <td><strong>{p.targetQuantity} units</strong></td>
                          <td>
                            <div style={{ fontSize: '0.85rem' }}>
                              Allocated: <strong>{totalAllocated}</strong> / {p.targetQuantity}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: remaining > 0 ? '#059669' : '#64748b', fontWeight: 600 }}>
                              {remaining > 0 ? `${remaining} units remaining to batch` : 'Fully batched on floor'}
                            </div>
                          </td>
                          <td>
                            <div>Start: {p.startDate ? new Date(p.startDate).toLocaleDateString() : 'Immediate'}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              End: {p.endDate ? new Date(p.endDate).toLocaleDateString() : 'Open'}
                            </div>
                          </td>
                          <td>
                            <span
                              className={`badge-status ${
                                p.status === 'Planned'
                                  ? 'ordered'
                                  : p.status === 'In Production'
                                  ? 'in-production'
                                  : 'verified'
                              }`}
                            >
                              {p.status}
                            </span>
                          </td>
                          <td>{p.creator?.name || 'General Manager'}</td>
                          <td>
                            <button
                              className="btn-table-action primary"
                              onClick={() =>
                                setModalOpen({
                                  ...modalOpen,
                                  createBatch: true,
                                  selectedPlanId: p.planId,
                                })
                              }
                              disabled={remaining <= 0}
                              style={{ opacity: remaining <= 0 ? 0.5 : 1 }}
                            >
                              + Generate Batch
                            </button>
                          </td>
                        </tr>
                      );
                    })}

                    {plans.length === 0 && (
                      <tr>
                        <td colSpan="8">
                          <div className="empty-state">
                            <div className="empty-state-icon"></div>
                            <h4>No Production Plans from GM</h4>
                            <p>
                              The General Manager has not scheduled any plans yet. Plans will appear here once verified raw materials are reserved.
                            </p>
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

        {/* =========================================================================
            TAB 3: ACTIVE BATCHES & STAGE SUPERVISION
           ========================================================================= */}
        {activeTab === 'batches' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Batch Execution &amp; Stage Supervision</h2>
                <p>Supervise each stage (Cutting &rarr; Stitching &rarr; Embroidery &rarr; Finishing) and report processed output.</p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-primary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createBatch: true, selectedPlanId: null })}
                >
                  + Generate New Batch
                </button>
              </div>
            </div>

            <div className="table-card">
              <div className="table-card-header">
                <div className="table-filter-tabs">
                  {['ALL', 'CUTTING', 'STITCHING', 'EMBROIDERY', 'FINISHING', 'COMPLETED'].map((tab) => (
                    <button
                      key={tab}
                      className={`filter-tab-btn ${stageFilter === tab ? 'active' : ''}`}
                      onClick={() => setStageFilter(tab)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
                <div className="supervisor-batches-controls">
                  <div className="supervisor-search-wrap">
                    <input
                      type="text"
                      className="supervisor-search-input"
                      placeholder="Search by batch number or ID..."
                      aria-label="Search batches by batch number or ID"
                      value={batchSearchQuery}
                      onChange={(e) => setBatchSearchQuery(e.target.value)}
                    />
                    {batchSearchQuery && (
                      <button
                        type="button"
                        className="supervisor-search-clear"
                        onClick={() => setBatchSearchQuery('')}
                        aria-label="Clear batch search"
                        title="Clear search"
                      >
                        &times;
                      </button>
                    )}
                  </div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    Showing {filteredBatches.length} of {batches.length} batches
                  </span>
                </div>
              </div>

              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Batch Info</th>
                      <th>Product</th>
                      <th>Batch Size</th>
                      <th>Floor Stage Stepper</th>
                      <th>Current Station</th>
                      <th>Supervisor Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBatches.map((b) => (
                      <tr key={b.batchId}>
                        <td>
                          <strong>{b.batchNumber}</strong>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            ID #{b.batchId} &bull; Plan #{b.planId}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{b.productionPlan?.product?.productName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Category: {b.productionPlan?.product?.category}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0369a1' }}>
                            {b.quantity}
                          </div>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>garment units</span>
                        </td>
                        <td>
                          <div className="batch-stages-stepper">
                            {b.stages?.map((st, idx) => {
                              const isCompleted = st.status === 'Completed';
                              const isInProgress = st.status === 'In Progress';
                              return (
                                <React.Fragment key={st.stageId}>
                                  <span
                                    className={`stage-pill ${
                                      isCompleted
                                        ? 'completed'
                                        : isInProgress
                                        ? 'in-progress'
                                        : 'pending'
                                    }`}
                                    title={`${st.stageName}: ${st.status}`}
                                  >
                                    {isCompleted ? '' : isInProgress ? '' : '○'} {st.stageName}
                                  </span>
                                  {idx < b.stages.length - 1 && (
                                    <span className="stage-stepper-arrow">&rarr;</span>
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </div>

                          <div className="progress-bar-container">
                            <div
                              className="progress-bar-fill"
                              style={{ width: `${b.progress?.progressPercent || 0}%` }}
                            ></div>
                          </div>
                        </td>
                        <td>
                          <span
                            className={`badge-status ${
                              b.status === 'Completed'
                                ? 'verified'
                                : b.status === 'In Production'
                                ? 'ordered'
                                : 'pending'
                            }`}
                          >
                            {b.status === 'Completed' ? 'Ready for QC' : b.currentStage}
                          </span>
                        </td>
                        <td>
                          <div className="table-action-btns">
                            <button
                              className="btn-table-action primary"
                              onClick={() => setModalOpen({ ...modalOpen, updateStage: b })}
                            >
                              Supervise Stage
                            </button>
                            <button
                              className="btn-table-action"
                              onClick={() => setModalOpen({ ...modalOpen, recordProgress: b })}
                            >
                              Log Output
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {filteredBatches.length === 0 && (
                      <tr>
                        <td colSpan="6">
                          <div className="empty-state">
                            <div className="empty-state-icon"></div>
                            <h4>No Batches Found</h4>
                            <p>
                              {batches.length > 0
                                ? 'No batches match your current search or stage filter.'
                                : 'Generate a batch from the Master Plans tab to start floor operations.'}
                            </p>
                            {batches.length > 0 && (batchSearchQuery || stageFilter !== 'ALL') && (
                              <button
                                type="button"
                                className="btn-table-action"
                                style={{ marginTop: '0.75rem' }}
                                onClick={() => {
                                  setBatchSearchQuery('');
                                  setStageFilter('ALL');
                                }}
                              >
                                Reset Filters
                              </button>
                            )}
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

        {/* =========================================================================
            TAB 4: WORKSTATION QUEUES & STATION DISPATCH
           ========================================================================= */}
        {activeTab === 'queues' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Workstation Queues &amp; Station Dispatch</h2>
                <p>FIFO queues of waiting eligible batches. Claim and advance the next batch when a workstation becomes free.</p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-primary-action"
                  onClick={() => handleOfferNextBatch(activeQueueStage)}
                >
                  Offer Next Batch to {activeQueueStage}
                </button>
              </div>
            </div>

            <div className="table-card">
              <div className="table-card-header">
                <div className="table-filter-tabs">
                  {['Cutting', 'Stitching', 'Embroidery', 'Finishing'].map((stName) => (
                    <button
                      key={stName}
                      className={`filter-tab-btn ${activeQueueStage === stName ? 'active' : ''}`}
                      onClick={() => handleQueueStageChange(stName)}
                    >
                      {stName} Workstation Queue
                    </button>
                  ))}
                </div>
                <button
                  className="btn-table-action primary"
                  onClick={() => handleOfferNextBatch(activeQueueStage)}
                >
                  Offer Next Batch &rarr;
                </button>
              </div>

              <div style={{ padding: '1.25rem' }}>
                <div className="alert-box info" style={{ marginBottom: '1.25rem' }}>
                  <div>
                    <strong>Workstation: {activeQueueStage}</strong> &bull; Total Waiting Eligible Batches:{' '}
                    <strong>{queueItems.length}</strong>
                    <div style={{ fontSize: '0.78rem', marginTop: '4px' }}>
                      Batches only enter this queue when their predecessor stage is 100% completed. Clicking "Offer Next Batch" automatically allocates the first batch in line to active production.
                    </div>
                  </div>
                </div>

                <div className="table-responsive">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Queue Position</th>
                        <th>Batch Code</th>
                        <th>Garment Product</th>
                        <th>Quantity</th>
                        <th>Current Status</th>
                        <th>Workstation Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {queueItems.map((item) => (
                        <tr key={item.batchId}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                              <span className="queue-pos-badge">#{item.queuePosition}</span>
                              <span style={{ fontWeight: 600 }}>Next in line</span>
                            </div>
                          </td>
                          <td><strong>{item.batchNumber}</strong></td>
                          <td>{item.productName}</td>
                          <td><strong>{item.quantity} units</strong></td>
                          <td>
                            <span className="stage-pill pending">
                              Waiting for {activeQueueStage}
                            </span>
                          </td>
                          <td>
                            {item.queuePosition === 1 ? (
                              <button
                                className="btn-table-action primary"
                                onClick={() => handleOfferNextBatch(activeQueueStage)}
                              >
                                Allocate &amp; Start &rarr;
                              </button>
                            ) : (
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                Waiting for position #1
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}

                      {queueItems.length === 0 && (
                        <tr>
                          <td colSpan="6">
                            <div className="empty-state">
                              <div className="empty-state-icon"></div>
                              <h4>Workstation Queue is Empty</h4>
                              <p>
                                There are no batches waiting for the {activeQueueStage} workstation.
                                Batches will appear here once their prerequisite operations are complete.
                              </p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'reworks' && (
          <div className="workspace-section" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* QC Accepted Batches */}
            <div className="table-card">
              <div className="table-card-header">
                <div>
                  <h3 className="table-card-title">QC Accepted Batches</h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    Completed batches verified and approved by the Quality Inspector.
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
                        <th>QC Approval Status</th>
                        <th>Inspector</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inspections
                        .filter((ins) => ins.result === 'Accepted')
                        .map((ins) => (
                          <tr key={ins.inspectionId}>
                            <td><strong>#{ins.batch?.batchId}</strong></td>
                            <td>{ins.batch?.batchNumber}</td>
                            <td>{ins.batch?.productionPlan?.product?.productName || 'Shirts'}</td>
                            <td>{ins.batch?.quantity} pcs</td>
                            <td>
                              <span className="status-badge" style={{ backgroundColor: '#dcfce7', color: '#166534' }}>
                                Accepted
                              </span>
                            </td>
                            <td>{ins.inspector?.name || 'Quality Inspector'}</td>
                          </tr>
                        ))}
                      {inspections.filter((ins) => ins.result === 'Accepted').length === 0 && (
                        <tr>
                          <td colSpan="6">
                            <div className="empty-state">
                              <h4>No Accepted Batches Yet</h4>
                              <p>Batches accepted by the Quality Inspector will appear here.</p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
              </div>
            </div>

            {/* QC Rejected / Rework Required */}
            <div className="table-card">
              <div className="table-card-header">
                <div>
                  <h3 className="table-card-title">QC Rejected / Rework Required</h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    Batches rejected by the Quality Inspector with defect details, defective quantity, and comments.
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
                        <th>Product</th>
                        <th>Total Qty</th>
                        <th>Defective Qty</th>
                        <th>Rejection Reason</th>
                        <th>Inspector Comment</th>
                        <th>Inspector</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reworks.map((r) => {
                        const rawText = r.remarks || r.inspection?.remarks || '';
                        const defMatch = rawText.match(/\[Defective Qty:\s*(\d+)\]/i);
                        const defQty = defMatch ? `${defMatch[1]} pcs` : '—';
                        const cleanComment = rawText.replace(/\[Defective Qty:\s*\d+\]\s*/i, '').trim() || '—';

                        return (
                          <tr key={r.reworkId}>
                            <td><strong>#{r.reworkId}</strong></td>
                            <td><strong>#{r.inspection?.batch?.batchId}</strong></td>
                            <td>{r.inspection?.batch?.batchNumber}</td>
                            <td>{r.inspection?.batch?.productionPlan?.product?.productName || 'Shirts'}</td>
                            <td>{r.inspection?.batch?.quantity} pcs</td>
                            <td>{defQty}</td>
                            <td>{r.reworkReason}</td>
                            <td>{cleanComment}</td>
                            <td>{r.inspection?.inspector?.name || 'Quality Inspector'}</td>
                            <td><span className="status-badge">{r.status}</span></td>
                            <td>
                              {r.status === 'Pending' && (
                                <button
                                  className="btn-table-action"
                                  onClick={async () => {
                                    try {
                                      await api.qc.updateReworkStatus(r.reworkId, 'In Progress');
                                      showNotification('success', `Rework #${r.reworkId} marked In Progress.`);
                                      loadData();
                                    } catch (err) {
                                      showNotification('error', err.message);
                                    }
                                  }}
                                >
                                  Start Rework
                                </button>
                              )}
                              {r.status === 'In Progress' && (
                                <button
                                  className="btn-table-action"
                                  onClick={async () => {
                                    try {
                                      await api.qc.updateReworkStatus(r.reworkId, 'Completed');
                                      showNotification('success', `Rework #${r.reworkId} marked Completed.`);
                                      loadData();
                                    } catch (err) {
                                      showNotification('error', err.message);
                                    }
                                  }}
                                >
                                  Complete Rework
                                </button>
                              )}
                              {r.status === 'Completed' && <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Done</span>}
                            </td>
                          </tr>
                        );
                      })}
                      {reworks.length === 0 && (
                        <tr>
                          <td colSpan="11">
                            <div className="empty-state">
                              <h4>No Rework Pieces</h4>
                              <p>There are currently no batches rejected for rework by Quality Control.</p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
              </div>
            </div>

            {/* Pending QC */}
            <div className="table-card">
              <div className="table-card-header">
                <div>
                  <h3 className="table-card-title">Pending QC Verification</h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    Completed batches awaiting Quality Inspector review.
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
                      </tr>
                    </thead>
                    <tbody>
                      {batches
                        .filter(
                          (b) =>
                            b.status === 'Completed' &&
                            !inspections.some((ins) => ins.batchId === b.batchId)
                        )
                        .map((b) => (
                          <tr key={b.batchId}>
                            <td><strong>#{b.batchId}</strong></td>
                            <td>{b.batchNumber}</td>
                            <td>{b.productionPlan?.product?.productName || 'Shirts'}</td>
                            <td>{b.quantity} pcs</td>
                            <td><span className="status-badge">Pending QC</span></td>
                          </tr>
                        ))}
                      {batches.filter(
                        (b) =>
                          b.status === 'Completed' &&
                          !inspections.some((ins) => ins.batchId === b.batchId)
                      ).length === 0 && (
                        <tr>
                          <td colSpan="5">
                            <div className="empty-state">
                              <h4>No Batches Pending QC</h4>
                              <p>All completed batches have been inspected.</p>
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

      {/* =========================================================================
          MODALS
         ========================================================================= */}
      {modalOpen.createBatch && (
        <CreateBatchModal
          plans={plans}
          initialPlanId={modalOpen.selectedPlanId}
          onClose={() => setModalOpen({ ...modalOpen, createBatch: false, selectedPlanId: null })}
          onSuccess={(msg) => {
            showNotification('success', msg);
            loadData();
          }}
        />
      )}

      {modalOpen.updateStage && (
        <UpdateStageModal
          batch={modalOpen.updateStage}
          onClose={() => setModalOpen({ ...modalOpen, updateStage: null })}
          onSuccess={(msg) => {
            showNotification('success', msg);
            loadData();
          }}
        />
      )}

      {modalOpen.recordProgress && (
        <RecordProgressModal
          batch={modalOpen.recordProgress}
          onClose={() => setModalOpen({ ...modalOpen, recordProgress: null })}
          onSuccess={(msg) => {
            showNotification('success', msg);
            loadData();
          }}
        />
      )}
    </div>
  );
}
