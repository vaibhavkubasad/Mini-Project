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
      {/* VIEW 2: When a role is selected */}
      {selectedRole ? (
        <div className="login-card-wrapper" style={{ width: 'min(480px, 100%)' }}>
          <div className="login-direct-card" id="view-selected-role">
            <p className="login-selected-label">You selected:</p>
            <h2 className="login-selected-role-name">{selectedRole.name}</h2>

            <div style={{ marginTop: '4px', marginBottom: '14px' }}>
              <button 
                type="button" 
                className="btn-change-role"
                onClick={handleResetRole}
                id="btn-select-different-role"
              >
                <span>&#x1F504; Select a different role</span>
              </button>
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

            <p className="login-selected-prompt">
              Enter your username and password to continue.
            </p>

            <form onSubmit={handleLogin} className="login-card-form">
              <input 
                id="input-username"
                type="text" 
                placeholder="Username" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
              <input 
                id="input-password"
                type="password" 
                placeholder="Password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button 
                type="button" 
                className="demo-fill-btn"
                onClick={handlePrefill}
              >
                Auto-fill credentials for {selectedRole.name}
              </button>

              <button 
                type="submit" 
                className="user-type-login-button"
                id="btn-login-submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Authenticating..." : `Login as ${selectedRole.name}`}
              </button>

              <div style={{ textAlign: 'center', marginTop: '10px' }}>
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
                  Enter Phase 1 Workspace as Demo {selectedRole.name} &rarr;
                </button>
              </div>

              {message && (
                <p className={`user-type-message user-type-message-${message.type}`} id="login-message-box">
                  {message.text}
                </p>
              )}
            </form>
          </div>
        </div>
      ) : (
        /* VIEW 1: When no role selected */
        <div className="user-type-panel" id="view-role-selection">
          <div style={{ display: 'flex', justifyContent: 'flex-start', width: '100%', marginBottom: '0.75rem' }}>
            <Link
              to="/"
              style={{
                fontSize: '0.82rem',
                color: 'var(--text-muted)',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                textDecoration: 'none',
              }}
            >
              &larr; Back to Home
            </Link>
          </div>

          <div className="user-type-brand">
            <img 
              src="/prabhat_logo.png" 
              alt="Prabhat Creations" 
              className="user-type-logo-img" 
            />
            <div className="user-type-brand-text">
              <div className="user-type-brand-title">PRABHAT</div>
              <div className="user-type-brand-sub">CREATIONS</div>
            </div>
          </div>

          <h1>Select User Type</h1>
          <p className="user-type-description">
            Choose your role to access the Garment Manufacturing System Phase 1 interface.
          </p>

          <div className="user-type-buttons" id="view-role-buttons">
            {ROLES.map((role) => (
              <button 
                key={role.id}
                type="button"
                className="role-select-btn"
                onClick={() => handleSelectRole(role)}
                id={`btn-role-${role.id}`}
              >
                {role.name}
              </button>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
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
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              🚀 Launch General Manager Workspace (Phase 1) &rarr;
            </button>
          </div>
        </div>
      )}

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
