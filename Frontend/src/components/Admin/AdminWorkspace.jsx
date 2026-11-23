import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { ROLES as DEFAULT_ROLES } from '../../roles';
import '../Phase1/workspace.css';
import './admin.css';

import CreateEmployeeModal from './CreateEmployeeModal';
import EditEmployeeModal from './EditEmployeeModal';
import CreateRoleModal from './CreateRoleModal';
import CreateSupplierModal from '../Phase1/CreateSupplierModal';
import CreateProductModal from '../Phase1/CreateProductModal';
import CreateMaterialModal from '../Phase1/CreateMaterialModal';

export default function AdminWorkspace() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('supervision');

  // Custom roles persisted in localStorage
  const [customRoles, setCustomRoles] = useState(() => {
    try {
      const saved = localStorage.getItem('gms_custom_roles');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const allRoles = [...DEFAULT_ROLES, ...customRoles];

  // Data states
  const [employees, setEmployees] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [rawMaterials, setRawMaterials] = useState([]);
  const [stockSummary, setStockSummary] = useState([]);
  const [orders, setOrders] = useState([]);
  const [plans, setPlans] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [modalOpen, setModalOpen] = useState({
    createEmployee: false,
    editEmployee: null, // holds employee object
    createRole: false,
    createSupplier: false,
    createProduct: false,
    createMaterial: false,
  });

  // Notification Banner
  const [notification, setNotification] = useState(null);

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr));
    }, 6000);
  };

  // Fetch all administrative & operational resources
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, suppRes, prodRes, matRes, stockRes, ordRes, planRes, batchRes] =
        await Promise.all([
          api.auth.listUsers().catch(() => ({ data: [] })),
          api.suppliers.list().catch(() => ({ data: [] })),
          api.products.list().catch(() => ({ data: [] })),
          api.rawMaterials.list().catch(() => ({ data: [] })),
          api.rawMaterials.getStockSummary().catch(() => ({ data: [] })),
          api.materialOrders.list().catch(() => ({ data: [] })),
          api.productionPlans.list().catch(() => ({ data: [] })),
          api.batches.list().catch(() => ({ data: [] })),
        ]);

      setEmployees(empRes.data || []);
      setSuppliers(suppRes.data || []);
      setProducts(prodRes.data || []);
      setRawMaterials(matRes.data || []);
      setStockSummary(stockRes.data || []);
      setOrders(ordRes.data || []);
      setPlans(planRes.data || []);
      setBatches(batchRes.data || []);
    } catch (err) {
      showNotification('error', `Error loading administrative data: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Deactivate/Delete Employee
  const handleDeleteEmployee = async (emp) => {
    if (emp.userId === user?.userId) {
      showNotification('error', 'You cannot deactivate your own active Admin account.');
      return;
    }

    if (!window.confirm(`Are you sure you want to deactivate or remove employee '${emp.name}'?`)) {
      return;
    }

    try {
      await api.auth.deleteUser(emp.userId);
      showNotification('success', `Employee '${emp.name}' deactivated successfully.`);
      loadData();
    } catch (err) {
      showNotification('error', err.message);
    }
  };

  // Save new custom role
  const handleAddCustomRole = (newRole) => {
    const updated = [...customRoles, newRole];
    setCustomRoles(updated);
    localStorage.setItem('gms_custom_roles', JSON.stringify(updated));
    showNotification('success', `New role '${newRole.name}' defined and available for employee assignment.`);
  };

  // Metrics
  const totalVerifiedStock = stockSummary.reduce((sum, it) => sum + (it.availableStock || 0), 0);
  const activeOrdersCount = orders.filter((o) => o.status !== 'Verified').length;
  const inProductionBatches = batches.filter((b) => b.status === 'In Production').length;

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
                <span className="brand-badge" style={{ backgroundColor: '#fef3c7', color: '#b45309' }}>
                  Admin Governance Center
                </span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                System Administration &bull; User Management, Role Assignment & Whole Work Supervision
              </div>
            </div>
          </div>

          <div className="workspace-user-bar">
            <button
              className="btn-table-action"
              onClick={() => navigate('/supervisor')}
              title="Inspect Floor Supervisor Operations"
              style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              <span>⚙️ Floor Terminal</span>
            </button>

            <button
              className="btn-table-action"
              onClick={() => navigate('/workspace')}
              title="Inspect factory operations as General Manager"
              style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              <span>🏭 Open GM Workspace</span>
            </button>

            <div className="admin-badge-pill">
              <span>🛡️ <strong>{user?.name || 'Administrator'}</strong></span>
              <span className="admin-role-tag">Admin</span>
            </div>

            <button
              className="btn-logout"
              onClick={() => {
                logout();
                navigate('/');
              }}
              title="Sign out or switch user"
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
            className={`workspace-tab-btn ${activeTab === 'supervision' ? 'active' : ''}`}
            onClick={() => setActiveTab('supervision')}
          >
            <span>🌐 Factory Supervision</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'employees' ? 'active' : ''}`}
            onClick={() => setActiveTab('employees')}
          >
            <span>👥 Employees & Users (US-02)</span>
            <span className="tab-badge">{employees.length}</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'roles' ? 'active' : ''}`}
            onClick={() => setActiveTab('roles')}
          >
            <span>🛡️ Role Management</span>
            <span className="tab-badge">{allRoles.length}</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'suppliers' ? 'active' : ''}`}
            onClick={() => setActiveTab('suppliers')}
          >
            <span>🏢 Suppliers</span>
            <span className="tab-badge">{suppliers.length}</span>
          </button>
          <button
            className={`workspace-tab-btn ${activeTab === 'catalog' ? 'active' : ''}`}
            onClick={() => setActiveTab('catalog')}
          >
            <span>👔 Products & Materials</span>
            <span className="tab-badge">{products.length + rawMaterials.length}</span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="workspace-content">
        {/* Sync Indicator & Notifications */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <span>⏳ Synchronizing system records with database...</span>
          </div>
        )}

        {notification && (
          <div className={`alert-box ${notification.type}`}>
            <span>{notification.message}</span>
            <button
              onClick={() => setNotification(null)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}
            >
              ✕
            </button>
          </div>
        )}

        {/* =========================================================================
            TAB 1: FACTORY SUPERVISION (Supervise the Whole Work)
           ========================================================================= */}
        {activeTab === 'supervision' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Factory Supervision & Operational Oversight</h2>
                <p>Centralized view of factory resources, ongoing production batches, and workforce capacity.</p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-primary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createEmployee: true })}
                >
                  + Add New Employee
                </button>
                <button
                  className="btn-secondary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createSupplier: true })}
                >
                  + Add Supplier
                </button>
                <button
                  className="btn-secondary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createProduct: true })}
                >
                  + Add Product
                </button>
              </div>
            </div>

            {/* Supervision Stat Matrix */}
            <div className="supervision-grid">
              <div className="supervision-card">
                <div className="supervision-card-header">
                  <span className="supervision-card-title">Authorized Workforce</span>
                  <div className="supervision-card-icon" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
                    👥
                  </div>
                </div>
                <div className="supervision-card-val">{employees.length}</div>
                <div className="supervision-card-desc">
                  {employees.filter((e) => e.status === 'Active').length} Active &bull; {allRoles.length} Configured Roles
                </div>
              </div>

              <div className="supervision-card">
                <div className="supervision-card-header">
                  <span className="supervision-card-title">Procurement Orders</span>
                  <div className="supervision-card-icon" style={{ backgroundColor: '#fef3c7', color: '#d97706' }}>
                    📦
                  </div>
                </div>
                <div className="supervision-card-val">{orders.length}</div>
                <div className="supervision-card-desc">
                  {orders.filter((o) => o.status === 'Verified').length} Verified &bull; {activeOrdersCount} In Pipeline
                </div>
              </div>

              <div className="supervision-card">
                <div className="supervision-card-header">
                  <span className="supervision-card-title">Verified Raw Stock</span>
                  <div className="supervision-card-icon" style={{ backgroundColor: '#ecfdf5', color: '#059669' }}>
                    🧵
                  </div>
                </div>
                <div className="supervision-card-val">{totalVerifiedStock}</div>
                <div className="supervision-card-desc">
                  Units available across {rawMaterials.length} raw material types
                </div>
              </div>

              <div className="supervision-card">
                <div className="supervision-card-header">
                  <span className="supervision-card-title">Manufacturing Batches</span>
                  <div className="supervision-card-icon" style={{ backgroundColor: '#fdf4ff', color: '#c026d3' }}>
                    ⚙️
                  </div>
                </div>
                <div className="supervision-card-val">{batches.length}</div>
                <div className="supervision-card-desc">
                  {inProductionBatches} In Production &bull; {plans.length} Master Plans
                </div>
              </div>
            </div>

            {/* Operational Department Supervision Panels */}
            <div style={{ marginBottom: '2rem' }}>
              {/* Workforce Distribution */}
              <div className="table-card">
                <div className="table-card-header">
                  <span className="table-card-title">Staffing by Department Role</span>
                  <button className="btn-table-action" onClick={() => setActiveTab('employees')}>
                    Manage Users &rarr;
                  </button>
                </div>
                <div className="table-responsive">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Role Title</th>
                        <th>Department</th>
                        <th>Headcount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allRoles.map((r) => {
                        const count = employees.filter((e) => e.role === r.name).length;
                        return (
                          <tr key={r.id || r.name}>
                            <td><strong>{r.name}</strong></td>
                            <td>{r.badge || 'Operations'}</td>
                            <td>
                              <span style={{ fontWeight: 700, color: count > 0 ? 'var(--primary)' : 'var(--text-muted)' }}>
                                {count} employee(s)
                              </span>
                            </td>
                            <td>
                              <span className={`badge-status ${count > 0 ? 'verified' : 'pending'}`}>
                                {count > 0 ? 'Staffed' : 'Unassigned'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: EMPLOYEES & USERS (US-02 User Management & Role Assignment)
           ========================================================================= */}
        {activeTab === 'employees' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Workforce & Employee Directory (US-02)</h2>
                <p>Register new factory personnel, assign operational roles, and manage access privileges.</p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-primary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createEmployee: true })}
                >
                  + Add New Employee
                </button>
              </div>
            </div>

            <div className="table-card">
              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>User ID</th>
                      <th>Employee Name</th>
                      <th>Username</th>
                      <th>Assigned Role</th>
                      <th>Contact Phone</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map((emp) => (
                      <tr key={emp.userId}>
                        <td><strong>#{emp.userId}</strong></td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{emp.name}</div>
                          {emp.userId === user?.userId && (
                            <span style={{ fontSize: '0.7rem', color: 'var(--primary)', fontWeight: 700 }}>
                              (Current User)
                            </span>
                          )}
                        </td>
                        <td><code>{emp.username}</code></td>
                        <td>
                          <span
                            className="admin-role-tag"
                            style={{
                              background:
                                emp.role === 'Admin'
                                  ? 'linear-gradient(135deg, #d4a017 0%, #b45309 100%)'
                                  : emp.role === 'General Manager'
                                  ? 'var(--primary)'
                                  : emp.role === 'Production Supervisor'
                                  ? '#0284c7'
                                  : emp.role === 'Quality Inspector'
                                  ? '#7c3aed'
                                  : '#059669',
                            }}
                          >
                            {emp.role}
                          </span>
                        </td>
                        <td>{emp.contactNo || 'N/A'}</td>
                        <td>
                          <span className={emp.status === 'Active' ? 'badge-active' : 'badge-inactive'}>
                            {emp.status}
                          </span>
                        </td>
                        <td>
                          <div className="table-action-btns">
                            <button
                              className="btn-table-action primary"
                              onClick={() => setModalOpen({ ...modalOpen, editEmployee: emp })}
                            >
                              Edit / Reassign Role
                            </button>
                            {emp.userId !== user?.userId && (
                              <button
                                className="btn-table-action"
                                style={{ color: '#b91c1c', borderColor: '#fca5a5' }}
                                onClick={() => handleDeleteEmployee(emp)}
                              >
                                {emp.status === 'Active' ? 'Deactivate' : 'Remove'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}

                    {employees.length === 0 && (
                      <tr>
                        <td colSpan="7">
                          <div className="empty-state">
                            <div className="empty-state-icon">👥</div>
                            <h4>No Employees Registered</h4>
                            <p>Add your first factory employee and assign their operational role.</p>
                            <button
                              className="btn-primary-action"
                              style={{ margin: '0 auto' }}
                              onClick={() => setModalOpen({ ...modalOpen, createEmployee: true })}
                            >
                              + Add New Employee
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
            TAB 3: ROLE MANAGEMENT & ACCESS PERMISSIONS
           ========================================================================= */}
        {activeTab === 'roles' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Factory Role Definitions & Permissions</h2>
                <p>Configured system roles governing access across the 4 factory engines.</p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-primary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createRole: true })}
                >
                  + Define New Factory Role
                </button>
              </div>
            </div>

            <div className="roles-grid">
              {allRoles.map((r) => {
                const count = employees.filter((e) => e.role === r.name).length;
                return (
                  <div key={r.id || r.name} className="role-card-item">
                    <div>
                      <div className="role-card-top">
                        <span className="role-card-name">{r.name}</span>
                        <span className="role-card-badge" style={{ backgroundColor: 'var(--soft-green)', color: 'var(--primary)' }}>
                          {r.badge || 'Operations'}
                        </span>
                      </div>
                      <p className="role-card-desc">{r.description}</p>

                      <strong style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '8px' }}>
                        Authorized System Actions:
                      </strong>
                      <ul className="role-card-permissions">
                        {r.allowedActions?.slice(0, 4).map((act, idx) => (
                          <li key={idx}>{act}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="role-card-footer">
                      <span className="role-user-count">
                        👥 {count} assigned employee(s)
                      </span>
                      <button
                        className="btn-table-action"
                        onClick={() => {
                          setActiveTab('employees');
                        }}
                      >
                        View Members &rarr;
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 4: SUPPLIER DIRECTORY
           ========================================================================= */}
        {activeTab === 'suppliers' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Approved Suppliers & Vendors</h2>
                <p>Maintain contact and mill details for fabric, yarn, and accessories suppliers.</p>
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
                      <th>ID</th>
                      <th>Company / Mill Name</th>
                      <th>Official Email</th>
                      <th>Contact Phone</th>
                      <th>Factory Address</th>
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
                            <div className="empty-state-icon">🏢</div>
                            <h4>No Suppliers in Directory</h4>
                            <p>Register fabric mills, trim vendors, and thread suppliers.</p>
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
            TAB 5: PRODUCT & MATERIAL CATALOG
           ========================================================================= */}
        {activeTab === 'catalog' && (
          <div>
            <div className="view-header">
              <div className="view-title-group">
                <h2>Manufacturing Catalog & Raw Materials</h2>
                <p>Register apparel designs for production planning and raw fabrics for procurement.</p>
              </div>
              <div className="view-actions-group">
                <button
                  className="btn-primary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createProduct: true })}
                >
                  + Add Garment Product
                </button>
                <button
                  className="btn-secondary-action"
                  onClick={() => setModalOpen({ ...modalOpen, createMaterial: true })}
                >
                  + Register Raw Material
                </button>
              </div>
            </div>

            {/* Products Table */}
            <div className="table-card" style={{ marginBottom: '2rem' }}>
              <div className="table-card-header">
                <span className="table-card-title">Garment Products Catalog</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {products.length} products defined
                </span>
              </div>
              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Product ID</th>
                      <th>Product Name</th>
                      <th>Category</th>
                      <th>Unit</th>
                      <th>Description</th>
                      <th>Active Plans</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.productId}>
                        <td><strong>#{p.productId}</strong></td>
                        <td><strong>{p.productName}</strong></td>
                        <td>{p.category}</td>
                        <td>{p.unit}</td>
                        <td>{p.description || 'N/A'}</td>
                        <td>
                          <span style={{ fontWeight: 600, color: 'var(--primary)' }}>
                            {p._count?.productionPlans || 0} plan(s)
                          </span>
                        </td>
                      </tr>
                    ))}

                    {products.length === 0 && (
                      <tr>
                        <td colSpan="6">
                          <div className="empty-state">
                            <div className="empty-state-icon">👔</div>
                            <h4>No Products in Catalog</h4>
                            <p>Add garments (shirts, trousers, jackets) to enable master production planning.</p>
                            <button
                              className="btn-primary-action"
                              style={{ margin: '0 auto' }}
                              onClick={() => setModalOpen({ ...modalOpen, createProduct: true })}
                            >
                              + Add Garment Product
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Raw Materials Table */}
            <div className="table-card">
              <div className="table-card-header">
                <span className="table-card-title">Raw Material Stock Summary</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {rawMaterials.length} materials registered
                </span>
              </div>
              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Material ID</th>
                      <th>Material Name</th>
                      <th>Category</th>
                      <th>Verified Available Stock</th>
                      <th>Incoming Pipeline</th>
                      <th>Stock Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockSummary.map((m) => (
                      <tr key={m.materialId}>
                        <td><strong>#{m.materialId}</strong></td>
                        <td><strong>{m.materialName}</strong></td>
                        <td>{m.category}</td>
                        <td>
                          <span style={{ fontWeight: 700, color: '#166534' }}>
                            {m.availableStock}
                          </span>{' '}
                          {m.unit}
                        </td>
                        <td>{m.incomingPipeline} {m.unit}</td>
                        <td>
                          <span
                            className={`badge-status ${
                              m.availableStock > 0 ? 'verified' : m.incomingPipeline > 0 ? 'ordered' : 'pending'
                            }`}
                          >
                            {m.status}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {stockSummary.length === 0 && (
                      <tr>
                        <td colSpan="6">
                          <div className="empty-state">
                            <div className="empty-state-icon">🧵</div>
                            <h4>No Raw Materials Registered</h4>
                            <p>Register fabric, threads, trims, and packaging materials.</p>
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
      </main>

      {/* =========================================================================
          MODALS
         ========================================================================= */}
      {modalOpen.createEmployee && (
        <CreateEmployeeModal
          rolesList={allRoles}
          onClose={() => setModalOpen({ ...modalOpen, createEmployee: false })}
          onSuccess={(msg) => {
            showNotification('success', msg);
            loadData();
          }}
        />
      )}

      {modalOpen.editEmployee && (
        <EditEmployeeModal
          employee={modalOpen.editEmployee}
          rolesList={allRoles}
          onClose={() => setModalOpen({ ...modalOpen, editEmployee: null })}
          onSuccess={(msg) => {
            showNotification('success', msg);
            loadData();
          }}
        />
      )}

      {modalOpen.createRole && (
        <CreateRoleModal
          onClose={() => setModalOpen({ ...modalOpen, createRole: false })}
          onSuccess={handleAddCustomRole}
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

      {modalOpen.createProduct && (
        <CreateProductModal
          onClose={() => setModalOpen({ ...modalOpen, createProduct: false })}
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
    </div>
  );
}
