import React from 'react';

export default function Features() {
  const features = [
    {
      engine: "E1 & E2",
      icon: "📋",
      title: "Order & Batch Tracking",
      description: "Groups incoming customer garment orders into structured production batches, tracking exact quantities, fabric specs, and delivery deadlines from day one."
    },
    {
      engine: "E3",
      icon: "⚡",
      title: "Priority Scheduling Engine",
      description: "Uses a binary heap priority queue to rank tasks so urgent orders take precedence, automatically checking fabric and trim stock before dispatching tasks to the floor."
    },
    {
      engine: "E4",
      icon: "🔒",
      title: "Workflow Coordination & Locks",
      description: "Enforces strict prerequisite graphs so batches cannot bypass stages (Cutting → Stitching → Finishing → Packing) with mutual exclusion locks to prevent concurrent edits."
    },
    {
      engine: "E2 & E5",
      icon: "🔍",
      title: "Quality Inspections & Audits",
      description: "Captures passed, rejected, and reworked quantities per batch with strict mathematical validation ensuring quantities stay non-negative and within batch totals."
    }
  ];

  return (
    <section className="features-section" id="features">
      <div className="container">
        <div className="section-header">
          <span className="section-tag">System Capabilities</span>
          <h2 className="section-title">What the System Does</h2>
          <p className="section-subtitle">
            Engineered specifically to solve real manufacturing bottlenecks on the garment factory floor,
            unifying production planning, execution, and quality control.
          </p>
        </div>

        <div className="features-grid">
          {features.map((feature, idx) => (
            <div key={idx} className="feature-card">
              <div className="feature-icon-box">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
              <span className="feature-engine-badge">Engine: {feature.engine}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
