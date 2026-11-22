import React, { useState } from 'react';

export default function CreateRoleModal({ onClose, onSuccess }) {
  const [roleName, setRoleName] = useState('');
  const [badge, setBadge] = useState('Floor Operations');
  const [description, setDescription] = useState('');
  const [allowedActionsText, setAllowedActionsText] = useState('');
  const [error, setError] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!roleName.trim()) {
      setError('Role name is required.');
      return;
    }

    const actions = allowedActionsText
      .split('\n')
      .map((a) => a.trim())
      .filter(Boolean);

    const newRole = {
      id: roleName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: roleName.trim(),
      badge: badge.trim(),
      description: description.trim() || 'Custom factory operational role.',
      allowedActions: actions.length > 0 ? actions : ['Execute assigned floor duties', 'Submit shift logs'],
      tagline: `Operational duty for ${roleName.trim()}`,
      isCustom: true,
    };

    onSuccess(newRole);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>🛡️ Define New Factory Role</h3>
          <button className="btn-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert-box error">{error}</div>}

            <div className="form-group">
              <label>Role Title / Name *</label>
              <input
                type="text"
                placeholder="e.g. Cutting Master, Inventory Controller, Quality Auditor"
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Department / Badge Category *</label>
              <select value={badge} onChange={(e) => setBadge(e.target.value)}>
                <option value="Floor Operations">Floor Operations</option>
                <option value="Quality Assurance">Quality Assurance</option>
                <option value="Supply & Inventory">Supply & Inventory</option>
                <option value="Production Strategy">Production Strategy</option>
                <option value="Maintenance & Tools">Maintenance & Tools</option>
                <option value="System Administration">System Administration</option>
              </select>
            </div>

            <div className="form-group">
              <label>Role Description</label>
              <textarea
                rows="2"
                placeholder="Brief summary of duties and responsibilities..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Allowed Actions (One per line)</label>
              <textarea
                rows="3"
                placeholder="e.g.&#10;Verify cutting patterns&#10;Log daily scrap percentage&#10;Approve material requisitions"
                value={allowedActionsText}
                onChange={(e) => setAllowedActionsText(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-logout" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary-action">
              Save Role Definition
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
