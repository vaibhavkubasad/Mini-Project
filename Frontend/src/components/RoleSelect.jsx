import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ROLES, getRoleById } from '../roles';

export default function RoleSelect() {
  const navigate = useNavigate();
  const { role: routeRoleParam } = useParams();

  const initialRole = routeRoleParam ? getRoleById(routeRoleParam) : null;
  const [selectedRole, setSelectedRole] = useState(initialRole);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (routeRoleParam) {
      const found = getRoleById(routeRoleParam);
      if (found) {
        setSelectedRole(found);
        setUsername(found.name.toLowerCase().replace(/\s+/g, '.'));
        setPassword('factory123');
        setMessage(null);
      }
    } else {
      setSelectedRole(null);
      setMessage(null);
    }
  }, [routeRoleParam]);

  const handleSelectRole = (roleItem) => {
    setSelectedRole(roleItem);
    setUsername(roleItem.name.toLowerCase().replace(/\s+/g, '.'));
    setPassword('factory123');
    setMessage(null);
    navigate(`/login/${roleItem.id}`, { replace: true });
  };

  const handleResetRole = () => {
    setSelectedRole(null);
    setUsername('');
    setPassword('');
    setMessage(null);
    navigate('/', { replace: true });
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setMessage({ type: 'error', text: 'Enter both username and password.' });
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setMessage({
        type: 'success',
        text: `✓ Login verified for ${selectedRole.name}! (Phase 1 prototype flow confirmed. Phase 2 connects SQL database).`
      });
    }, 350);
  };

  const handlePrefill = () => {
    if (selectedRole) {
      setUsername(selectedRole.name.toLowerCase().replace(/\s+/g, '.'));
      setPassword('factory123');
      setMessage(null);
    }
  };

  return (
    <div className="user-type-page">
      {/* VIEW 2: When a role is selected (Matches Screenshot 2) */}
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

              {message && (
                <p className={`user-type-message user-type-message-${message.type}`} id="login-message-box">
                  {message.text}
                </p>
              )}
            </form>
          </div>
        </div>
      ) : (
        /* VIEW 1: When no role selected (Matches Screenshot 1 without Back buttons) */
        <div className="user-type-panel" id="view-role-selection">
          {/* Brand header matching screenshot */}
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

          {/* Title and description */}
          <h1>Select User Type</h1>
          <p className="user-type-description">
            Choose the role you want to continue with and proceed to the next step.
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
        </div>
      )}
    </div>
  );
}
