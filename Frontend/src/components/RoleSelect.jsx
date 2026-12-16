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

  // Default to Admin or the route parameter role
  const initialRole = routeRoleParam ? getRoleById(routeRoleParam) : ROLES[0];
  const [selectedRole, setSelectedRole] = useState(initialRole || ROLES[0]);

  const [username, setUsername] = useState('prabhatjain');
  const [password, setPassword] = useState('Prabhat@123');
  const [message, setMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasNoUsers, setHasNoUsers] = useState(false);
  const [showSetupModal, setShowSetupModal] = useState(false);

  // Check if system has users
  useEffect(() => {
    api.auth
      .checkStatus()
      .then((res) => {
        if (res.data?.initialized === false) {
          setHasNoUsers(true);
        }
      })
      .catch(() => {
        // Backend offline or fallback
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
      } else if (userRole === 'Quality Inspector') {
        targetRoute = '/qc';
      } else if (userRole === 'Sales Manager') {
        targetRoute = '/sales';
      }

      setMessage({
        type: 'success',
        text: `Login verified for ${res?.user?.name || selectedRole?.name}! Redirecting...`,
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
    const isQC = selectedRole?.name === 'Quality Inspector';
    const isSales = selectedRole?.name === 'Sales Manager';
    const defaultUsername = isAdmin
      ? 'prabhatjain'
      : isSupervisor
      ? 'production.supervisor'
      : isQC
      ? 'quality.inspector'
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
          : userRole === 'Quality Inspector'
          ? '/qc'
          : userRole === 'Sales Manager'
          ? '/sales'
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
      navigate(isAdmin ? '/admin' : isSupervisor ? '/supervisor' : isQC ? '/qc' : isSales ? '/sales' : '/workspace');
    }
  };

  return (
    <div className="split-login-container">
      {/* =========================================================================
          LEFT HALF: BRAND SHOWCASE (Kaarva-style Atmospheric Editorial Side)
         ========================================================================= */}
      <div className="split-login-visual">
        <div className="split-brand-header">
          <img
            src="/prabhat_logo.png"
            alt="Prabhat Creations"
            className="split-brand-logo"
          />
          <span className="split-brand-name">PRABHAT CREATIONS</span>
        </div>

        <div className="split-hero-content">
          <span className="split-hero-tag">Enterprise Manufacturing Suite</span>
          <h1 className="split-hero-headline">
            One platform.
            <span className="serif-accent">A clearer path.</span>
          </h1>
          <p className="split-hero-desc">
            Seamlessly coordinate fabric procurement, verified inventory readiness,
            sequential stage execution, and role-governed workforce management.
          </p>
        </div>
      </div>

      {/* =========================================================================
          RIGHT HALF: CLEAN AUTHENTICATION FORM SIDE
         ========================================================================= */}
      <div className="split-login-form-side">
        <div className="split-top-bar">
          <Link to="/" className="split-back-link">
            &larr; BACK HOME
          </Link>
        </div>

        <div className="split-form-wrapper">
          <h2 className="split-form-title">Sign in to your account</h2>
          <p className="split-form-subtitle">
            Select your assigned factory role and enter your system credentials to access your workspace.
          </p>

          {hasNoUsers && (
            <div
              style={{
                background: '#fef3c7',
                border: '1px solid #fde68a',
                color: '#92400e',
                padding: '10px 14px',
                borderRadius: '8px',
                fontSize: '0.82rem',
                marginBottom: '1.25rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>Database has no users yet.</span>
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
                Create Admin
              </button>
            </div>
          )}

          {/* Role Selection Tabs */}
          <div className="split-role-selector-label">Factory Role</div>
          <div className="split-role-pills">
            {ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`split-role-pill ${selectedRole?.id === r.id ? 'active' : ''}`}
                onClick={() => handleSelectRole(r)}
              >
                {r.name}
              </button>
            ))}
          </div>

          <form onSubmit={handleLogin}>
            <div className="split-field-group">
              <label className="split-field-label">System Username</label>
              <input
                id="input-username"
                type="text"
                className="split-input"
                placeholder={selectedRole?.name === 'Admin' ? 'prabhatjain' : 'e.g. username'}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="split-field-group">
              <label className="split-field-label">Password</label>
              <input
                id="input-password"
                type="password"
                className="split-input"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="split-helper-row">
              <button
                type="button"
                className="split-autofill-btn"
                onClick={handlePrefill}
              >
                Auto-fill credentials for {selectedRole?.name}
              </button>
            </div>

            <button
              type="submit"
              className="split-submit-btn"
              id="btn-login-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Authenticating...' : `Sign in as ${selectedRole?.name || 'User'} →`}
            </button>

            <button
              type="button"
              className="split-demo-link"
              onClick={handleDemoBypass}
            >
              Explore workspace as Demo {selectedRole?.name} &rarr;
            </button>

            {message && (
              <div
                style={{
                  marginTop: '1rem',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  backgroundColor: message.type === 'success' ? '#ecfdf5' : '#fef2f2',
                  border: `1px solid ${message.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
                  color: message.type === 'success' ? '#065f46' : '#991b1b',
                }}
              >
                {message.text}
              </div>
            )}
          </form>
        </div>

        <div style={{ textAlign: 'center', fontSize: '0.75rem', color: '#999' }}>
          Prabhat Creations &bull; Garment Manufacturing System &copy; {new Date().getFullYear()}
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
