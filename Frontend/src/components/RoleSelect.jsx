import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ROLES, getRoleById } from '../roles';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import InitialSetupModal from './Phase1/InitialSetupModal';

export default function RoleSelect() {
  const navigate = useNavigate();
  const { role: routeRoleParam } = useParams();
  const { login, setUser, setToken } = useAuth();

  const initialRole = routeRoleParam ? getRoleById(routeRoleParam) : null;
  const [selectedRole, setSelectedRole] = useState(initialRole);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasNoUsers, setHasNoUsers] = useState(false);
  const [showSetupModal, setShowSetupModal] = useState(false);

  // Check if system has users
  useEffect(() => {
    api.auth.checkStatus()
      .then((res) => {
        if (res.data?.initialized === false) {
          setHasNoUsers(true);
        }
      })
      .catch(() => {
        // Backend might be offline or using mock
      });
  }, []);

  useEffect(() => {
    if (routeRoleParam) {
      const found = getRoleById(routeRoleParam);
      if (found) {
        setSelectedRole(found);
        if (found.name === 'Admin') {
          setUsername('prabhatjain');
          setPassword('Prabhat@123');
        } else {
          setUsername(found.name.toLowerCase().replace(/\s+/g, '.'));
          setPassword('factory123');
        }
        setMessage(null);
      }
    } else {
      setSelectedRole(null);
      setMessage(null);
    }
  }, [routeRoleParam]);

  const handleSelectRole = (roleItem) => {
    setSelectedRole(roleItem);
    if (roleItem.name === 'Admin') {
      setUsername('prabhatjain');
      setPassword('Prabhat@123');
    } else {
      setUsername(roleItem.name.toLowerCase().replace(/\s+/g, '.'));
      setPassword('factory123');
    }
    setMessage(null);
    navigate(`/login/${roleItem.id}`, { replace: true });
  };

  const handleResetRole = () => {
    setSelectedRole(null);
    setUsername('');
    setPassword('');
    setMessage(null);
    navigate('/signin', { replace: true });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setMessage({ type: 'error', text: 'Enter both username and password.' });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    try {
      const res = await login(username.trim(), password.trim());
      const userRole = res?.user?.role || selectedRole?.name;
      let targetRoute = '/workspace';
      if (userRole === 'Admin') {
        targetRoute = '/admin';
      } else if (userRole === 'Production Supervisor') {
        targetRoute = '/supervisor';
      }

      setMessage({
        type: 'success',
        text: `✓ Login verified for ${selectedRole?.name || 'User'}! Redirecting...`,
      });
      setTimeout(() => {
        navigate(targetRoute);
      }, 400);
    } catch (err) {
      setIsSubmitting(false);
      setMessage({
        type: 'error',
        text: err.message || 'Login failed. Please check your credentials.',
      });
    }
  };

  const handlePrefill = () => {
    if (selectedRole) {
      if (selectedRole.name === 'Admin') {
        setUsername('prabhatjain');
        setPassword('Prabhat@123');
      } else {
        setUsername(selectedRole.name.toLowerCase().replace(/\s+/g, '.'));
        setPassword('factory123');
      }
      setMessage(null);
    }
  };

  // Demo bypass for immediate interface exploration
  const handleDemoBypass = async () => {
    const isAdmin = selectedRole?.name === 'Admin';
    const isSupervisor = selectedRole?.name === 'Production Supervisor';
    const defaultUsername = isAdmin
      ? 'prabhatjain'
      : isSupervisor
      ? 'production.supervisor'
      : 'general.manager';
    const defaultPassword = isAdmin ? 'Prabhat@123' : 'factory123';

    try {
      const res = await login(defaultUsername, defaultPassword);
      const userRole = res?.user?.role || selectedRole?.name;
      const targetRoute =
        userRole === 'Admin'
          ? '/admin'
          : userRole === 'Production Supervisor'
          ? '/supervisor'
          : '/workspace';
      navigate(targetRoute);
    } catch {
      const demoUser = {
        userId: isAdmin ? 16 : isSupervisor ? 13 : 11,
        username: defaultUsername,
        name: isAdmin
          ? 'Prabhat Jain'
          : isSupervisor
          ? 'Suresh Patil (Supervisor)'
          : 'Rajesh Sharma (GM)',
        role: selectedRole?.name || (isAdmin ? 'Admin' : isSupervisor ? 'Production Supervisor' : 'General Manager'),
      };
      setUser(demoUser);
      setToken('demo-phase1-token');
      navigate(isAdmin ? '/admin' : isSupervisor ? '/supervisor' : '/workspace');
    }
  };

  return (
    <div className="user-type-page">
      <div className="auth-portal-wrapper">
        {/* LEFT COLUMN: Showcase / Role Context */}
        <div className="auth-showcase-column">
          <div>
            <div className="auth-showcase-brand">
              <img 
                src="/prabhat_logo.png" 
                alt="Prabhat Creations" 
                className="auth-showcase-logo" 
              />
              <div>
                <div className="auth-showcase-title">PRABHAT CREATIONS</div>
                <div className="auth-showcase-sub">Garment Manufacturing ERP</div>
              </div>
            </div>

            {!selectedRole ? (
              <>
                <div className="auth-showcase-hero">
                  <h2>Precision Apparel Manufacturing &amp; Floor Governance</h2>
                  <p>
                    A unified digital system coordinating procurement, fabric inventory, 
                    cut-to-pack line tracking, and multi-stage quality inspections.
                  </p>
                </div>

                <div className="auth-pillars-list">
                  <div className="auth-pillar-item">
                    <span className="auth-pillar-icon">🧵</span>
                    <div className="auth-pillar-text">
                      <h4>Procurement &amp; Material Stock</h4>
                      <p>Multi-item supplier delivery receipts and verified fabric stock governance.</p>
                    </div>
                  </div>

                  <div className="auth-pillar-item">
                    <span className="auth-pillar-icon">✂️</span>
                    <div className="auth-pillar-text">
                      <h4>Cut-to-Pack Stage Execution</h4>
                      <p>Governed sequential flow through Cutting, Stitching, Finishing, and Packing.</p>
                    </div>
                  </div>

                  <div className="auth-pillar-item">
                    <span className="auth-pillar-icon">🛡️</span>
                    <div className="auth-pillar-text">
                      <h4>Role-Segregated Workspaces</h4>
                      <p>Tailored portals ensuring clear accountability for every factory role.</p>
                    </div>
                  </div>

                  <div className="auth-pillar-item">
                    <span className="auth-pillar-icon">🔍</span>
                    <div className="auth-pillar-text">
                      <h4>Quality Assurance &amp; Audits</h4>
                      <p>Rigorous pass/defect/rework reconciliation with inspection clearance.</p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="auth-showcase-hero">
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <span style={{ fontSize: '1.8rem' }}>{selectedRole.icon || '👔'}</span>
                    <span className="auth-status-chip">{selectedRole.badge}</span>
                  </div>
                  <h2>{selectedRole.name} Workspace</h2>
                  <p>{selectedRole.description}</p>
                </div>

                <div className="auth-pillars-list">
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#fce7a2', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
                    Department Responsibilities:
                  </div>
                  {selectedRole.allowedActions?.map((action, idx) => (
                    <div key={idx} className="auth-pillar-item">
                      <span className="auth-pillar-icon">✓</span>
                      <div className="auth-pillar-text">
                        <h4>{action}</h4>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="auth-showcase-footer">
            <span>© 2026 Prabhat Creations</span>
            <span className="auth-status-chip">
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#22c55e', display: 'inline-block' }}></span>
              PostgreSQL Connected
            </span>
          </div>
        </div>

        {/* RIGHT COLUMN: Interactive Role Selector or Login Card */}
        <div className="auth-portal-column">
          {!selectedRole ? (
            /* VIEW 1: Department Role Selection */
            <div id="view-role-selection">
              <div className="auth-nav-bar">
                <Link to="/" className="auth-back-link">
                  &larr; Back to Home
                </Link>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  5 Workspaces Available
                </span>
              </div>

              <div className="auth-portal-header">
                <h2>Select Department Role</h2>
                <p>
                  Choose your designated factory role to sign in and open your operational workspace.
                </p>
              </div>

              {hasNoUsers && (
                <div
                  style={{
                    background: '#fef3c7',
                    border: '1px solid #fde68a',
                    color: '#92400e',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    marginBottom: '1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span>⚡ Database has no users yet.</span>
                  <button
                    type="button"
                    onClick={() => setShowSetupModal(true)}
                    style={{
                      background: '#d97706',
                      color: '#fff',
                      border: 'none',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontSize: '0.75rem',
                    }}
                  >
                    Create User
                  </button>
                </div>
              )}

              <div className="role-cards-container" id="view-role-buttons">
                {ROLES.map((role) => (
                  <div
                    key={role.id}
                    className="role-entry-card"
                    onClick={() => handleSelectRole(role)}
                    id={`btn-role-${role.id}`}
                  >
                    <div className="role-entry-main">
                      <div className="role-entry-icon">
                        {role.icon || '📁'}
                      </div>
                      <div className="role-entry-info">
                        <h3>
                          {role.name}
                          <span className="role-entry-badge">{role.badge}</span>
                        </h3>
                        <p>{role.description}</p>
                      </div>
                    </div>
                    <span className="role-entry-arrow">&rarr;</span>
                  </div>
                ))}
              </div>

              <div style={{ textAlign: 'center', marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--line)' }}>
                <button
                  type="button"
                  onClick={() => {
                    const gmRole = ROLES.find((r) => r.id === 'general-manager') || ROLES[1];
                    handleSelectRole(gmRole);
                  }}
                  style={{
                    background: 'var(--soft-green)',
                    color: 'var(--primary)',
                    border: '1px solid rgba(85, 107, 47, 0.3)',
                    padding: '0.6rem 1.25rem',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span>🚀 Launch General Manager Workspace</span>
                  <span>&rarr;</span>
                </button>
              </div>
            </div>
          ) : (
            /* VIEW 2: Role Login Form */
            <div id="view-selected-role">
              <div className="auth-nav-bar">
                <button
                  type="button"
                  className="auth-back-link"
                  onClick={handleResetRole}
                  style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                  id="btn-select-different-role"
                >
                  &larr; Choose a different role
                </button>
                <Link to="/" className="auth-back-link">
                  Home
                </Link>
              </div>

              <div className="auth-portal-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '1.4rem' }}>{selectedRole.icon || '👤'}</span>
                  <span className="role-entry-badge">{selectedRole.badge}</span>
                </div>
                <h2>Sign In as {selectedRole.name}</h2>
                <p>
                  Enter your assigned credentials to access the {selectedRole.name} dashboard.
                </p>
              </div>

              <form onSubmit={handleLogin} className="login-card-form">
                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '4px', color: 'var(--text)' }}>
                    System Username
                  </label>
                  <input
                    id="input-username"
                    type="text"
                    placeholder="e.g. prabhatjain"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '4px', color: 'var(--text)' }}>
                    Password
                  </label>
                  <input
                    id="input-password"
                    type="password"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="button"
                  className="demo-fill-btn"
                  onClick={handlePrefill}
                  style={{ marginBottom: '1rem', width: '100%' }}
                >
                  ⚡ Auto-fill credentials for {selectedRole.name}
                </button>

                <button
                  type="submit"
                  className="user-type-login-button"
                  id="btn-login-submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Authenticating..." : `Sign In as ${selectedRole.name}`}
                </button>

                <div style={{ textAlign: 'center', marginTop: '12px' }}>
                  <button
                    type="button"
                    onClick={handleDemoBypass}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary)',
                      fontSize: '0.82rem',
                      textDecoration: 'underline',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Direct Workspace Access as {selectedRole.name} &rarr;
                  </button>
                </div>

                {message && (
                  <p className={`user-type-message user-type-message-${message.type}`} id="login-message-box" style={{ marginTop: '1rem' }}>
                    {message.text}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>
      </div>

      {showSetupModal && (
        <InitialSetupModal
          onClose={() => setShowSetupModal(false)}
          onSuccess={(msg) => {
            setMessage({ type: 'success', text: msg });
            setHasNoUsers(false);
          }}
        />
      )}
    </div>
  );
}
