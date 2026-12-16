import React from 'react';

export default function Features() {
  const features = [
    {
      category: "Order Management",
      icon: "01",
      title: "Batch & Order Tracking",
      description: "Convert incoming customer garment orders into structured production batches, tracking exact quantities, fabric specifications, and delivery deadlines from day one."
    },
    {
      category: "Resource Planning",
      icon: "02",
      title: "Smart Production Scheduling",
      description: "Intelligently sequence manufacturing tasks based on order priority and customer due dates, automatically verifying raw material availability before floor release."
    },
    {
      category: "Shop Floor Control",
      icon: "03",
      title: "Governed Stage Progression",
      description: "Enforce strict prerequisite workflows so batches advance sequentially through Cutting, Stitching, Finishing, and Packing without skipped operations."
    },
    {
      category: "Quality Assurance",
      icon: "04",
      title: "Precision Quality Audits",
      description: "Capture passed, rejected, and reworked quantities per batch with real-time inspection logging and strict reconciliation against total batch quantities."
    }
  ];

  return (
    <section className="features-section" id="features">
      <div className="container">
        <div className="section-header">
          <span className="section-tag">Platform Capabilities</span>
          <h2 className="section-title">Engineered for Garment Manufacturing</h2>
          <p className="section-subtitle">
            Designed specifically to eliminate bottlenecks, prevent material shortages, 
            and bring complete digital transparency to every step of the apparel production lifecycle.
          </p>
        </div>

        <div className="features-grid">
          {features.map((feature, idx) => (
            <div key={idx} className="feature-card">
              <div className="feature-icon-box">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
              <span className="feature-engine-badge">{feature.category}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
