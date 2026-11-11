import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getRoleById } from '../roles';

export default function LoginForm() {
  const { role: roleParam } = useParams();
  const navigate = useNavigate();

  const roleData = getRoleById(roleParam);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);

  // Initialize email with role default if available
  useEffect(() => {
    if (roleData) {
      setEmail(roleData.defaultEmail);
      setPassword('factoryPass2026');
      setSubmitted(false);
    }
  }, [roleData]);

  if (!roleData) {
    return (
      <div className="page-container">
        <div className="container" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
          <h2>Role Not Found</h2>
          <p style={{ color: 'var(--text-secondary)', margin: '1rem 0 2rem' }}>
            The requested role identifier does not exist in the system configuration.
          </p>
          <Link to="/signin" className="btn-primary">
            &larr; View Available Roles
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const handleQuickFill = () => {
    setEmail(roleData.defaultEmail);
    setPassword('factoryPass2026');
    setSubmitted(false);
  };

  return (
    <div className="page-container">
      <div className="container">
        {/* Breadcrumb Navigation */}
        <div className="page-breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/signin">Role Selection</Link>
          <span>/</span>
          <span>{roleData.name} Sign In</span>
        </div>

        <div className="login-container">
          {/* Back button returns to the role screen as required */}
          <button 
            type="button" 
            className="login-back-btn"
            onClick={() => navigate('/signin')}
            id="btn-back-to-roles"
          >
            <span aria-hidden="true">&larr;</span>
            <span>Back to Role Selection</span>
          </button>

          <div className="login-header">
            <img 
              src="/prabhat_logo.png" 
              alt="Prabhat Creations" 
              className="brand-logo-img login-brand-logo" 
            />
            <h2>Workstation Sign In</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Garment Manufacturing System Portal
            </p>
            <div className="login-role-pill">
              <span>Active Role:</span>
              <strong>{roleData.name}</strong>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="role-indicator">
                Assigned Role Scope
              </label>
              <input 
                id="role-indicator"
                type="text" 
                className="form-input" 
                value={`${roleData.name} — ${roleData.badge}`} 
                readOnly 
              />
              <div className="form-helper">
                {roleData.description}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="input-email">
                Factory Staff Email / ID
              </label>
              <input 
                id="input-email"
                type="email" 
                className="form-input" 
                required 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@prabhatcreations.com" 
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="input-password">
                Password
              </label>
              <input 
                id="input-password"
                type="password" 
                className="form-input" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••" 
              />
            </div>

            <button 
              type="button" 
              className="demo-fill-btn"
              onClick={handleQuickFill}
            >
              Prefill Demo Credentials for {roleData.name}
            </button>

            <button 
              type="submit" 
              className="btn-submit-login"
              id="btn-login-submit"
            >
              Sign In as {roleData.name}
            </button>
          </form>

          {/* Verification feedback for Phase 1 */}
          {submitted && (
            <div className="login-status-box" id="login-success-box">
              <h6>Flow Successfully Verified!</h6>
              <p>
                Role <strong>{roleData.name}</strong> was recognized and processed through E1 routing.
              </p>
              <p style={{ marginTop: '0.4rem', fontSize: '0.8rem', color: '#14532d' }}>
                Note: In Phase 1, there is no database authentication yet. This step confirms the 
                routing and component handoff is working as planned for evaluation.
              </p>
              <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.75rem' }}>
                <button 
                  type="button" 
                  className="btn-outline" 
                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                  onClick={() => navigate('/signin')}
                >
                  Switch Role
                </button>
                <button 
                  type="button" 
                  className="btn-outline" 
                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                  onClick={() => navigate('/')}
                >
                  Return to Home
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
