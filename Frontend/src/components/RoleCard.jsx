import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function RoleCard({ role }) {
  const navigate = useNavigate();

  const handleSelectRole = () => {
    navigate(`/login/${role.id}`);
  };

  // Human-readable icon indicator
  const getIcon = (type) => {
    switch (type) {
      case 'shield': return 'AD';
      case 'chart': return 'GM';
      case 'cogs': return 'PS';
      case 'check': return 'QC';
      case 'box': return 'SM';
      default: return 'US';
    }
  };

  return (
    <div className="role-card" id={`role-card-${role.id}`}>
      <div className="role-card-header">
        <div className="role-icon" aria-hidden="true">
          {getIcon(role.iconType)}
        </div>
        <span className="role-badge">{role.badge}</span>
      </div>

      <h3 className="role-title">{role.name}</h3>
      <p className="role-desc">{role.description}</p>

      <div className="role-actions-title">Allowed Capabilities &amp; Scope:</div>
      <ul className="role-actions-list">
        {role.allowedActions.map((action, idx) => (
          <li key={idx} className="role-action-item">
            <span className="action-dot">•</span>
            <span>{action}</span>
          </li>
        ))}
      </ul>

      <button 
        type="button" 
        className="role-card-btn"
        onClick={handleSelectRole}
        id={`btn-select-${role.id}`}
      >
        <span>Continue as {role.name}</span>
        <span aria-hidden="true">&rarr;</span>
      </button>
    </div>
  );
}
