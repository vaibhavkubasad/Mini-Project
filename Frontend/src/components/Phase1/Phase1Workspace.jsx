import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import './workspace.css';

import CreateOrderModal from './CreateOrderModal';
import RecordReceiptModal from './RecordReceiptModal';
import CreatePlanModal from './CreatePlanModal';
import CreateSupplierModal from './CreateSupplierModal';
import CreateMaterialModal from './CreateMaterialModal';
import CreateProductModal from './CreateProductModal';
import InitialSetupModal from './InitialSetupModal';

export default function Phase1Workspace() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Active view tab
  const [activeTab, setActiveTab] = useState('dashboard');
  const [orderFilter, setOrderFilter] = useState('ALL');

  // Data states
  const [suppliers, setSuppliers] = useState([]);
  const [rawMaterials, setRawMaterials] = useState([]);
  const [stockSummary, setStockSummary] = useState([]);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [plans, setPlans] = useState([]);
  const [reworks, setReworks] = useState([]);
  const [dispatches, setDispatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [modalOpen, setModalOpen] = useState({
    createOrder: false,
    recordReceipt: null, // holds order object
    createPlan: false,
    createSupplier: false,
    createMaterial: false,
    createProduct: false,
    initialSetup: false,
  });

  // Notification Banner
  const [notification, setNotification] = useState(null);

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr));
    }, 6000);
  };

  // Fetch all Phase 1 resources
  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [suppRes, matRes, stockRes, ordRes, prodRes, planRes, reworkRes, dispRes] = await Promise.all([
        api.suppliers.list().catch(() => ({ data: [] })),
        api.rawMaterials.list().catch(() => ({ data: [] })),
        api.rawMaterials.getStockSummary().catch(() => ({ data: [] })),
        api.materialOrders.list().catch(() => ({ data: [] })),
        api.products.list().catch(() => ({ data: [] })),
        api.productionPlans.list().catch(() => ({ data: [] })),
        api.qc.listReworks().catch(() => ({ data: [] })),
        api.sales.listDispatches().catch(() => ({ data: [] })),
      ]);

      setSuppliers(suppRes.data || []);
      setRawMaterials(matRes.data || []);
      setStockSummary(stockRes.data || []);
      setOrders(ordRes.data || []);
      setProducts(prodRes.data || []);
      setPlans(planRes.data || []);
      setReworks(reworkRes.data || []);
      setDispatches(dispRes.data || []);
    } catch (err) {
      if (!silent) showNotification('error', `Error loading factory data: ${err.message}`);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => loadData(true), 5000);
    return () => clearInterval(interval);
  }, [loadData]);

  // Handle Mark as Ordered
  const handleMarkOrdered = async (orderId) => {
    try {
      await api.materialOrders.updateStatus(orderId, 'Ordered');
      showNotification('success', `Order #${orderId} marked as 'Ordered'. Awaiting supplier shipment.`);
      loadData();
    } catch (err) {
      showNotification('error', err.message);
    }
  };

  // Handle General Manager Order Verification
  const handleVerifyOrder = async (orderId) => {
    try {
      await api.materialOrders.verify(orderId);
      showNotification(
        'success',
        `Order #${orderId} successfully verified by General Manager! Raw material stock updated atomically in database.`
      );
      loadData();
    } catch (err) {
      showNotification('error', err.message);
    }
  };

  // Handle Delete Product
  const handleDeleteProduct = async (prod) => {
    if (!window.confirm(`Are you sure you want to delete product '${prod.productName}'?`)) {
      return;
    }
    try {
      await api.products.delete(prod.productId);
      showNotification('success', `Product '${prod.productName}' deleted successfully.`);
      loadData();
    } catch (err) {
      showNotification('error', err.message);
    }
  };

  // Handle Delete Production Plan
  const handleDeletePlan = async (plan) => {
    if (!window.confirm(`Are you sure you want to delete Master Production Plan #${plan.planId} for '${plan.product?.productName}'?`)) {
      return;
    }
    try {
      await api.productionPlans.delete(plan.planId);
      showNotification('success', `Production plan #${plan.planId} deleted successfully.`);
      loadData();
    } catch (err) {
      showNotification('error', err.message);
    }
  };

  // Handle Delete Raw Material
  const handleDeleteMaterial = async (mat) => {
    if (!window.confirm(`Are you sure you want to delete raw material '${mat.materialName}' from inventory?`)) {
      return;
    }
    try {
      await api.rawMaterials.delete(mat.materialId);
      showNotification('success', `Raw material '${mat.materialName}' deleted successfully.`);
      loadData();
    } catch (err) {
      showNotification('error', err.message);
    }
  };

  // Filter orders
  const filteredOrders = orders.filter((o) => {
    if (orderFilter === 'ALL') return true;
    return o.status?.toUpperCase() === orderFilter;
  });

  // Calculate Metrics
  const totalVerifiedStock = stockSummary.reduce((sum, it) => sum + (it.availableStock || 0), 0);
  const pendingOrdersCount = orders.filter((o) => o.status === 'Pending').length;
  const receivedAwaitingVerifyCount = orders.filter((o) => o.status === 'Received').length;
  const verifiedOrdersCount = orders.filter((o) => o.status === 'Verified').length;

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
                <span className="brand-badge">Phase 1 Workflow</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Garment Manufacturing System &bull; Procurement & Production Planning
              </div>
            </div>
          </div>

          <div className="workspace-user-bar">
            <div className="user-badge-pill">
              <span><strong>{user?.name || 'General Manager'}</strong></span>
              <span className="user-role-tag">{user?.role || 'General Manager'}</span>
            </div>
            <button
              className="btn-logout"
              onClick={() => {
                logout();
                navigate('/');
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
            className={`workspace-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <span>Overview & KPIs</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <span>Material Orders</span>
            <span className="tab-badge">{orders.length}</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'inventory' ? 'active' : ''}`}
            onClick={() => setActiveTab('inventory')}
          >
            <span>Raw Materials & Stock</span>
            <span className="tab-badge">{rawMaterials.length}</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'suppliers' ? 'active' : ''}`}
            onClick={() => setActiveTab('suppliers')}
          >
            <span>Suppliers</span>
            <span className="tab-badge">{suppliers.length}</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'production' ? 'active' : ''}`}
            onClick={() => setActiveTab('production')}
          >
            <span>Production Plans</span>
            <span className="tab-badge">{plans.length}</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'dispatches' ? 'active' : ''}`}
            onClick={() => setActiveTab('dispatches')}
          >
            <span>Sales & Deliveries</span>
            <span className="tab-badge">{dispatches.length}</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'reworks' ? 'active' : ''}`}
            onClick={() => setActiveTab('reworks')}
          >
            <span>QC Rework &amp; Rejections</span>
            <span className="tab-badge" style={{ backgroundColor: reworks.length > 0 ? '#fee2e2' : undefined, color: reworks.length > 0 ? '#991b1b' : undefined }}>
              {reworks.length}
            </span>
          </button>
        </div>
      </nav>

      {/* Main Container */}
      <main className="workspace-content">
        {/* Notification Banner */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <span>Synchronizing factory data with server...</span>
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
            TAB 1: OVERVIEW & DASHBOARD
           ========================================================================= */}
        {activeTab === 'dashboard' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Factory Overview & Procurement Pipeline</h2>
                <p>Real-time visibility from raw material ordering to verified production readiness.</p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-primary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createOrder: true })}
                >
                  + New Material Order
                </button>
                <button
                  className="btn-secondary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createPlan: true })}
                >
                  + New Production Plan
                </button>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon green"></div>
                <div className="stat-info">
                  <p>Verified Raw Materials</p>
                  <h3>{totalVerifiedStock}</h3>
                  <span>Units ready for production</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon amber"></div>
                <div className="stat-info">
                  <p>Pending GM Verification</p>
                  <h3>{receivedAwaitingVerifyCount}</h3>
                  <span>Deliveries awaiting signoff</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon blue"></div>
                <div className="stat-info">
                  <p>Material Orders</p>
                  <h3>{orders.length}</h3>
                  <span>{verifiedOrdersCount} Verified &bull; {pendingOrdersCount} Pending</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon olive"></div>
                <div className="stat-info">
                  <p>Master Production Plans</p>
                  <h3>{plans.length}</h3>
                  <span>Handed to Production Supervisor</span>
                </div>
              </div>
            </div>

            {/* Visual Workflow Flow */}
            <div className="workflow-stepper-card">
              <div className="workflow-stepper-header">
                <h3>End-to-End Manufacturing Flow</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  General Manager — Procurement to Production Release
                </span>
              </div>

              <div className="workflow-steps-row">
                <div className={`workflow-step-item ${suppliers.length > 0 ? 'active' : ''}`}>
                  <div className="step-num">1</div>
                  <div className="step-text">
                    <h4>Suppliers & Catalog</h4>
                    <p>{suppliers.length} Suppliers &bull; {rawMaterials.length} Materials</p>
                  </div>
                </div>

                <div className="step-arrow">&rarr;</div>

                <div className={`workflow-step-item ${orders.length > 0 ? 'active' : ''}`}>
                  <div className="step-num">2</div>
                  <div className="step-text">
                    <h4>Material Order</h4>
                    <p>Pending &rarr; Ordered</p>
                  </div>
                </div>

                <div className="step-arrow">&rarr;</div>

                <div className={`workflow-step-item ${orders.some((o) => o.status === 'Received') ? 'active' : ''}`}>
                  <div className="step-num">3</div>
                  <div className="step-text">
                    <h4>Delivery Receipt</h4>
                    <p>Record qty & condition</p>
                  </div>
                </div>

                <div className="step-arrow">&rarr;</div>

                <div className={`workflow-step-item ${verifiedOrdersCount > 0 ? 'active' : ''}`}>
                  <div className="step-num">4</div>
                  <div className="step-text">
                    <h4>GM Verification</h4>
                    <p>Atomic stock update</p>
                  </div>
                </div>

                <div className="step-arrow">&rarr;</div>

                <div className={`workflow-step-item ${plans.length > 0 ? 'active' : ''}`}>
                  <div className="step-num">5</div>
                  <div className="step-text">
                    <h4>Production Plan</h4>
                    <p>Material readiness check</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Summary Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '1.5rem' }}>
              {/* Recent Orders Preview */}
              <div className="table-card">
                <div className="table-card-header">
                  <span className="table-card-title">Recent Material Orders</span>
                  <button className="btn-table-action" onClick={() => setActiveTab('orders')}>
                    View All &rarr;
                  </button>
                </div>
                <div className="table-responsive">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Supplier</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 5).map((ord) => (
                        <tr key={ord.orderId}>
                          <td><strong>#{ord.orderId}</strong></td>
                          <td>{ord.supplier?.name || 'N/A'}</td>
                          <td>
                            <span className={`badge-status ${ord.status?.toLowerCase()}`}>
                              {ord.status}
                            </span>
                          </td>
                          <td>
                            {ord.status === 'Received' && (
                              <button
                                className="btn-table-action verify"
                                onClick={() => handleVerifyOrder(ord.orderId)}
                              >
                                GM Verify
                              </button>
                            )}
                            {ord.status === 'Pending' && (
                              <button
                                className="btn-table-action primary"
                                onClick={() => handleMarkOrdered(ord.orderId)}
                              >
                                Mark Ordered
                              </button>
                            )}
                            {ord.status === 'Verified' && (
                              <span style={{ fontSize: '0.8rem', color: '#166534', fontWeight: 600 }}>
                                Stock Added
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                      {orders.length === 0 && (
                        <tr>
                          <td colSpan="4" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                            No material orders yet. Click "+ New Material Order" to begin procurement.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Ready Stock Preview */}
              <div className="table-card">
                <div className="table-card-header">
                  <span className="table-card-title">Raw Material Stock Summary</span>
                  <button className="btn-table-action" onClick={() => setActiveTab('inventory')}>
                    Manage Inventory &rarr;
                  </button>
                </div>
                <div className="table-responsive">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Material</th>
                        <th>Category</th>
                        <th>Verified Stock</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stockSummary.slice(0, 5).map((st) => (
                        <tr key={st.materialId}>
                          <td><strong>{st.materialName}</strong></td>
                          <td>{st.category}</td>
                          <td><strong>{st.availableStock}</strong> {st.unit}</td>
                          <td>
                            <span
                              className={`badge-status ${
                                st.availableStock > 0
                                  ? 'verified'
                                  : st.incomingPipeline > 0
                                  ? 'ordered'
                                  : 'pending'
                              }`}
                            >
                              {st.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {stockSummary.length === 0 && (
                        <tr>
                          <td colSpan="4" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                            No raw materials registered yet. Add materials from the inventory tab.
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

        {/* =========================================================================
            TAB 2: MATERIAL ORDERS
           ========================================================================= */}
        {activeTab === 'orders' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Raw Material Orders (Procurement)</h2>
                <p>Create multi-item procurement orders, record delivery receipts, and verify stock additions.</p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-primary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createOrder: true })}
                >
                  + Create Material Order
                </button>
              </div>
            </div>

            <div className="table-card">
              <div className="table-card-header">
                <div className="table-filter-tabs">
                  {['ALL', 'PENDING', 'ORDERED', 'RECEIVED', 'VERIFIED'].map((tab) => (
                    <button
                      key={tab}
                      className={`filter-tab-btn ${orderFilter === tab ? 'active' : ''}`}
                      onClick={() => setOrderFilter(tab)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Showing {filteredOrders.length} of {orders.length} orders
                </span>
              </div>

              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Supplier</th>
                      <th>Order Date</th>
                      <th>Materials & Quantities</th>
                      <th>Required Date</th>
                      <th>Status</th>
                      <th>Workflow Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((ord) => {
                      const totalQty = ord.items?.reduce((sum, it) => sum + Number(it.quantity), 0) || 0;
                      return (
                        <tr key={ord.orderId}>
                          <td>
                            <strong>#{ord.orderId}</strong>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{ord.supplier?.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {ord.supplier?.email}
                            </div>
                          </td>
                          <td>
                            {ord.orderDate ? new Date(ord.orderDate).toLocaleDateString() : 'N/A'}
                          </td>
                          <td>
                            <div><strong>{totalQty} total units</strong></div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {ord.items?.map((it) => `${it.rawMaterial?.materialName} (${it.quantity})`).join(', ') || 'N/A'}
                            </div>
                          </td>
                          <td>
                            {ord.requiredDate ? new Date(ord.requiredDate).toLocaleDateString() : 'Immediate'}
                          </td>
                          <td>
                            <span className={`badge-status ${ord.status?.toLowerCase()}`}>
                              {ord.status}
                            </span>
                          </td>
                          <td>
                            <div className="table-action-btns">
                              {ord.status === 'Pending' && (
                                <button
                                  className="btn-table-action primary"
                                  onClick={() => handleMarkOrdered(ord.orderId)}
                                >
                                  Mark as Ordered
                                </button>
                              )}

                              {ord.status === 'Ordered' && (
                                <button
                                  className="btn-table-action"
                                  onClick={() => setModalOpen({ ...modalOpen, recordReceipt: ord })}
                                >
                                  Record Receipt
                                </button>
                              )}

                              {ord.status === 'Received' && (
                                <button
                                  className="btn-table-action verify"
                                  onClick={() => handleVerifyOrder(ord.orderId)}
                                >
                                  GM Verify Order
                                </button>
                              )}

                              {ord.status === 'Verified' && (
                                <span style={{ fontSize: '0.8rem', color: '#166534', fontWeight: 600 }}>
                                  Stock Verified
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {filteredOrders.length === 0 && (
                      <tr>
                        <td colSpan="7">
                          <div className="empty-state">
                            <div className="empty-state-icon"></div>
                            <h4>No Material Orders Found</h4>
                            <p>Create your first raw material procurement order with your supplier.</p>
                            <button
                              className="btn-primary-action"
                              style={{ margin: '0 auto' }}
                              onClick={() => setModalOpen({ ...modalOpen, createOrder: true })}
                            >
                              + Create Material Order
                            </button>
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
            TAB 3: RAW MATERIALS & INVENTORY
           ========================================================================= */}
        {activeTab === 'inventory' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Raw Materials & Live Inventory</h2>
                <p>Inventory automatically reflects General Manager verified receipts.</p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-primary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createMaterial: true })}
                >
                  + Register Raw Material
                </button>
              </div>
            </div>

            <div className="table-card">
              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Material ID</th>
                      <th>Material Name</th>
                      <th>Category</th>
                      <th>Verified Available Stock</th>
                      <th>Incoming Pipeline</th>
                      <th>Allocated to Plans</th>
                      <th>Stock Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockSummary.map((item) => (
                      <tr key={item.materialId}>
                        <td><strong>#{item.materialId}</strong></td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{item.materialName}</div>
                          {item.description && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {item.description}
                            </div>
                          )}
                        </td>
                        <td>{item.category}</td>
                        <td>
                          <span style={{ fontSize: '1rem', fontWeight: 700, color: '#166534' }}>
                            {item.availableStock}
                          </span>{' '}
                          {item.unit}
                        </td>
                        <td>
                          <span style={{ color: item.incomingPipeline > 0 ? '#2563eb' : 'var(--text-muted)' }}>
                            {item.incomingPipeline} {item.unit}
                          </span>
                        </td>
                        <td>
                          <span style={{ color: 'var(--text-muted)' }}>
                            {item.allocatedStock} {item.unit}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge-status ${
                              item.availableStock > 0
                                ? 'verified'
                                : item.incomingPipeline > 0
                                ? 'ordered'
                                : 'pending'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn-table-action"
                            style={{ color: '#dc2626', borderColor: '#fca5a5', background: '#fef2f2' }}
                            onClick={() => handleDeleteMaterial(item)}
                            title="Delete Raw Material"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}

                    {stockSummary.length === 0 && (
                      <tr>
                        <td colSpan="8">
                          <div className="empty-state">
                            <div className="empty-state-icon"></div>
                            <h4>No Raw Materials Registered</h4>
                            <p>Register fabric, thread, zippers, and trims in your factory catalog.</p>
                            <button
                              className="btn-primary-action"
                              style={{ margin: '0 auto' }}
                              onClick={() => setModalOpen({ ...modalOpen, createMaterial: true })}
                            >
                              + Register Raw Material
                            </button>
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
            TAB 4: SUPPLIERS DIRECTORY
           ========================================================================= */}
        {activeTab === 'suppliers' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Suppliers Directory</h2>
                <p>Manage raw material suppliers, yarn mills, and trim vendors.</p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-primary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createSupplier: true })}
                >
                  + Add New Supplier
                </button>
              </div>
            </div>

            <div className="table-card">
              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Supplier ID</th>
                      <th>Supplier Name</th>
                      <th>Email Address</th>
                      <th>Contact Number</th>
                      <th>Mill / Factory Address</th>
                    </tr>
                  </thead>
                  <tbody>
                    {suppliers.map((s) => (
                      <tr key={s.supplierId}>
                        <td><strong>#{s.supplierId}</strong></td>
                        <td><strong>{s.name}</strong></td>
                        <td>{s.email}</td>
                        <td>{s.contactNo}</td>
                        <td>{s.address}</td>
                      </tr>
                    ))}

                    {suppliers.length === 0 && (
                      <tr>
                        <td colSpan="5">
                          <div className="empty-state">
                            <div className="empty-state-icon"></div>
                            <h4>No Suppliers in Directory</h4>
                            <p>Add your first raw material supplier or mill vendor.</p>
                            <button
                              className="btn-primary-action"
                              style={{ margin: '0 auto' }}
                              onClick={() => setModalOpen({ ...modalOpen, createSupplier: true })}
                            >
                              + Add New Supplier
                            </button>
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
            TAB 5: PRODUCTION PLANS
           ========================================================================= */}
        {activeTab === 'production' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Master Production Plans</h2>
                <p>Created by General Manager with Material Readiness Check &bull; Available for Phase 2 Batches.</p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-secondary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createProduct: true })}
                >
                  + Add Product
                </button>
                <button
                  className="btn-primary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createPlan: true })}
                >
                  + Create Master Production Plan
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
                      <th>Start Date</th>
                      <th>Target End Date</th>
                      <th>Status</th>
                      <th>Created By</th>
                      <th>Batches (Phase 2)</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plans.map((p) => (
                      <tr key={p.planId}>
                        <td><strong>#{p.planId}</strong></td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{p.product?.productName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Category: {p.product?.category}
                          </div>
                          {p.rawMaterial && (
                            <div style={{ marginTop: '4px', fontSize: '0.75rem', color: '#047857', fontWeight: 600 }}>
                              Material: {p.rawMaterial.materialName} ({p.rawMaterial.requiredQuantity || p.targetQuantity} {p.rawMaterial.unit})
                            </div>
                          )}
                        </td>
                        <td><strong>{p.targetQuantity} units</strong></td>
                        <td>{p.startDate ? new Date(p.startDate).toLocaleDateString() : 'N/A'}</td>
                        <td>{p.endDate ? new Date(p.endDate).toLocaleDateString() : 'Open'}</td>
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
                          {p.batches && p.batches.length > 0 ? (
                            <div>
                              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0369a1' }}>
                                {p.batches.reduce((sum, b) => sum + (b.quantity || 0), 0)} units across {p.batches.length} batch(es)
                              </div>
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                {p.batches.filter((b) => b.status === 'Completed').reduce((sum, b) => sum + (b.quantity || 0), 0)} units ready for QC &bull; {p.batches.filter((b) => b.status === 'In Production').length} active on floor
                              </div>
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                              Ready for Supervisor to batch
                            </span>
                          )}
                        </td>
                        <td>
                          <button
                            className="btn-table-action"
                            style={{ color: '#dc2626', borderColor: '#fca5a5', background: '#fef2f2' }}
                            onClick={() => handleDeletePlan(p)}
                            title="Delete Production Plan"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}

                    {plans.length === 0 && (
                      <tr>
                        <td colSpan="9">
                          <div className="empty-state">
                            <div className="empty-state-icon"></div>
                            <h4>No Master Production Plans</h4>
                            <p>
                              Create a production plan once raw materials are verified in inventory.
                            </p>
                            <button
                              className="btn-primary-action"
                              style={{ margin: '0 auto' }}
                              onClick={() => setModalOpen({ ...modalOpen, createPlan: true })}
                            >
                              + Create Master Production Plan
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* GARMENT PRODUCTS CATALOG */}
            <div className="view-header" style={{ marginTop: '2.5rem' }}>
              <div className="view-title-group">
                <h3>Garment Products Catalog</h3>
                <p>Catalog of garment styles and products available for factory production runs.</p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-secondary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createProduct: true })}
                >
                  + Add New Product
                </button>
              </div>
            </div>

            <div className="table-card">
              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Product ID</th>
                      <th>Product Name</th>
                      <th>Category</th>
                      <th>Unit</th>
                      <th>Description</th>
                      <th>Linked Plans</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((prod) => {
                      const linkedPlansCount = plans.filter((pl) => pl.productId === prod.productId).length;
                      return (
                        <tr key={prod.productId}>
                          <td><strong>#{prod.productId}</strong></td>
                          <td>
                            <strong style={{ color: 'var(--text)' }}>{prod.productName}</strong>
                          </td>
                          <td>{prod.category}</td>
                          <td>{prod.unit}</td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {prod.description || '—'}
                          </td>
                          <td>
                            <span className="badge-status verified">
                              {linkedPlansCount} plan(s)
                            </span>
                          </td>
                          <td>
                            <button
                              className="btn-table-action"
                              style={{ color: '#dc2626', borderColor: '#fca5a5', background: '#fef2f2' }}
                              onClick={() => handleDeleteProduct(prod)}
                              title="Delete Product"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}

                    {products.length === 0 && (
                      <tr>
                        <td colSpan="7">
                          <div className="empty-state">
                            <div className="empty-state-icon"></div>
                            <h4>No Garment Products Registered</h4>
                            <p>Register shirts, trousers, or apparel to start scheduling production plans.</p>
                            <button
                              className="btn-secondary-action"
                              style={{ margin: '0 auto' }}
                              onClick={() => setModalOpen({ ...modalOpen, createProduct: true })}
                            >
                              + Add New Product
                            </button>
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
            TAB 6: SALES & WHOLESALE DELIVERIES (Reflected from Sales Manager Portal)
           ========================================================================= */}
        {activeTab === 'dispatches' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Wholesale Deliveries & Dispatch Status</h2>
                <p>Live wholesale dispatch status updated by the Sales Manager (including Out for Delivery shipments).</p>
              </div>
              <div className="view-actions-group">
                <button className="btn-secondary-action" onClick={loadData}>
                  Refresh Status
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
                      <th>Shop Address</th>
                      <th>Transport Details</th>
                      <th>Confirmed Qty</th>
                      <th>Dispatch Date</th>
                      <th>Delivery Status</th>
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
                            className={`badge-status ${
                              d.status === 'DELIVERED' || d.status === 'Delivered'
                                ? 'verified'
                                : 'in-production'
                            }`}
                          >
                            {d.status}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {dispatches.length === 0 && (
                      <tr>
                        <td colSpan="9">
                          <div className="empty-state">
                            <div className="empty-state-icon"></div>
                            <h4>No Wholesale Dispatches Yet</h4>
                            <p>When the Sales Manager dispatches QC-approved batches, they will appear here as Out for Delivery.</p>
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

        {activeTab === 'reworks' && (
          <div className="workspace-section">
            <div className="panel-card">
              <div className="panel-header">
                <div>
                  <h2 className="panel-title">QC Rework &amp; Rejected Batches</h2>
                  <p className="panel-subtitle">
                    Rejected pieces sent for rework by the Quality Inspector, including Batch ID and inspector comments.
                  </p>
                </div>
              </div>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Rework ID</th>
                      <th>Batch ID</th>
                      <th>Batch Number</th>
                      <th>Product</th>
                      <th>Quantity</th>
                      <th>Rework Reason</th>
                      <th>Inspector Comment</th>
                      <th>Inspector</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reworks.map((r) => (
                      <tr key={r.reworkId}>
                        <td><strong>#{r.reworkId}</strong></td>
                        <td><strong>#{r.inspection?.batch?.batchId}</strong></td>
                        <td>{r.inspection?.batch?.batchNumber}</td>
                        <td>{r.inspection?.batch?.productionPlan?.product?.productName || 'Shirts'}</td>
                        <td>{r.inspection?.batch?.quantity} pcs</td>
                        <td>{r.reworkReason}</td>
                        <td>{r.remarks || r.inspection?.remarks || '—'}</td>
                        <td>{r.inspection?.inspector?.name || 'Quality Inspector'}</td>
                        <td><span className="status-badge">{r.status}</span></td>
                      </tr>
                    ))}
                    {reworks.length === 0 && (
                      <tr>
                        <td colSpan="9">
                          <div className="empty-state">
                            <h4>No QC Rework Items</h4>
                            <p>All inspected batches have passed quality control or no rejections have been logged yet.</p>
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
      {modalOpen.createOrder && (
        <CreateOrderModal
          suppliers={suppliers}
          rawMaterials={rawMaterials}
          onClose={() => setModalOpen({ ...modalOpen, createOrder: false })}
          onSuccess={(msg) => {
            showNotification('success', msg);
            loadData();
          }}
        />
      )}

      {modalOpen.recordReceipt && (
        <RecordReceiptModal
          order={modalOpen.recordReceipt}
          onClose={() => setModalOpen({ ...modalOpen, recordReceipt: null })}
          onSuccess={(msg) => {
            showNotification('success', msg);
            loadData();
          }}
        />
      )}

      {modalOpen.createPlan && (
        <CreatePlanModal
          products={products}
          stockSummary={stockSummary}
          onClose={() => setModalOpen({ ...modalOpen, createPlan: false })}
          onSuccess={(msg) => {
            showNotification('success', msg);
            loadData();
          }}
          onOpenCreateProduct={() =>
            setModalOpen({ ...modalOpen, createPlan: false, createProduct: true })
          }
        />
      )}

      {modalOpen.createSupplier && (
        <CreateSupplierModal
          onClose={() => setModalOpen({ ...modalOpen, createSupplier: false })}
          onSuccess={(msg) => {
            showNotification('success', msg);
            loadData();
          }}
        />
      )}

      {modalOpen.createMaterial && (
        <CreateMaterialModal
          onClose={() => setModalOpen({ ...modalOpen, createMaterial: false })}
          onSuccess={(msg) => {
            showNotification('success', msg);
            loadData();
          }}
        />
      )}

      {modalOpen.createProduct && (
        <CreateProductModal
          onClose={() => setModalOpen({ ...modalOpen, createProduct: false })}
          onSuccess={(msg) => {
            showNotification('success', msg);
            loadData();
          }}
        />
      )}

      {modalOpen.initialSetup && (
        <InitialSetupModal
          onClose={() => setModalOpen({ ...modalOpen, initialSetup: false })}
          onSuccess={(msg) => {
            showNotification('success', msg);
            loadData();
          }}
        />
      )}
    </div>
  );
}
