import React from 'react';

export default function HowItWorks() {
  const steps = [
    {
      step: 1,
      title: "Order & Batching",
      role: "General Manager",
      description: "Customer orders are converted into manageable production batches with target quantities and priority deadlines."
    },
    {
      step: 2,
      title: "Cutting Stage",
      role: "Production Floor",
      description: "Raw fabric rolls are inspected, layered, and precision-cut into garment patterns based on the technical design pack."
    },
    {
      step: 3,
      title: "Stitching Stage",
      role: "Sewing Lines",
      description: "Components move into sewing lines where line operators stitch panels, collars, and seams in progressive workflow cells."
    },
    {
      step: 4,
      title: "Finishing Stage",
      role: "Finishing Unit",
      description: "Garments undergo trimming of loose threads, button attachment, seam pressing, and steam ironing to retail specs."
    },
    {
      step: 5,
      title: "Inspection & Packing",
      role: "Quality & Dispatch",
      description: "Final quality audits verify passed, rework, or rejected pieces before tagging, barcode scanning, folding, and packing."
    }
  ];

  return (
    <section className="how-it-works-section" id="workflow">
      <div className="container">
        <div className="section-header">
          <span className="section-tag">Factory Lifecycle</span>
          <h2 className="section-title">How It Works: Order to Packing Flow</h2>
          <p className="section-subtitle">
            From fabric procurement to finished garment dispatch, every batch follows a standardized, quality-assured manufacturing workflow.
          </p>
        </div>

        <div className="flow-strip">
          {steps.map((item) => (
            <div key={item.step} className="flow-step-card">
              <div className="flow-step-number">{item.step}</div>
              <h4>{item.title}</h4>
              <p className="flow-step-desc">{item.description}</p>
              <span className="flow-step-badge">{item.role}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
