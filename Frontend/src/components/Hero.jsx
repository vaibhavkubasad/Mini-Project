import React from 'react';
import { Link } from 'react-router-dom';

export default function Hero() {
  return (
    <section className="hero-section" id="overview">
      <div className="container">
        <div className="hero-content">
          {/* Left Column: Text & Actions */}
          <div className="hero-copy">
            <div className="hero-badge-wrap">
              <span className="hero-badge-dot"></span>
              <span>Smart Factory Operations &amp; Management Platform</span>
            </div>

            <h1 className="hero-title">
              Garment Manufacturing <span>System</span>
            </h1>

            <p className="hero-description">
              A modern, end-to-end operational platform built for Prabhat Creations. 
              Seamlessly manage raw material procurement, track production batches in real time, 
              orchestrate floor stages, and enforce rigorous quality control from fabric roll to final dispatch.
            </p>

            <div className="hero-cta-group">
              <Link to="/signin" className="btn-primary" id="hero-btn-signin">
                <span>Access System Portal</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
              <a href="#workflow" className="btn-outline">
                <span>View Production Flow</span>
                <span aria-hidden="true">&darr;</span>
              </a>
            </div>

            <div className="hero-meta-strip">
              <div className="hero-meta-item">
                <span className="hero-meta-value">100%</span>
                <span className="hero-meta-label">Batch Traceability</span>
              </div>
              <div className="hero-meta-item">
                <span className="hero-meta-value">5</span>
                <span className="hero-meta-label">Department Portals</span>
              </div>
              <div className="hero-meta-item">
                <span className="hero-meta-value">4</span>
                <span className="hero-meta-label">Factory Stages (Cut &rarr; Pack)</span>
              </div>
            </div>
          </div>

          {/* Right Column: Factory Operations Preview Card */}
          <div className="hero-visual-col" id="architecture">
            <div className="hero-visual-card">
              <div className="hero-visual-header">
                <div className="hero-visual-title">
                  <span>Factory Control Dashboard</span>
                </div>
                <div className="status-live-pill">
                  <span className="live-indicator"></span>
                  <span>Live Operations</span>
                </div>
              </div>

              <div className="architecture-engines-list">
                <div className="arch-engine-row">
                  <div className="arch-engine-code" style={{ background: '#ecfdf5', color: '#059669' }}>01</div>
                  <div className="arch-engine-info">
                    <h4>Procurement &amp; Material Verification</h4>
                    <p>Track supplier orders, inspect incoming fabrics, and verify raw stock availability.</p>
                  </div>
                </div>

                <div className="arch-engine-row">
                  <div className="arch-engine-code" style={{ background: '#eff6ff', color: '#2563eb' }}>02</div>
                  <div className="arch-engine-info">
                    <h4>Master Production Planning</h4>
                    <p>Automate capacity checks and schedule production plans with verified raw materials.</p>
                  </div>
                </div>

                <div className="arch-engine-row">
                  <div className="arch-engine-code" style={{ background: '#fef3c7', color: '#d97706' }}>03</div>
                  <div className="arch-engine-info">
                    <h4>Floor Stage Orchestration</h4>
                    <p>Guide batches sequentially through Cutting, Stitching, Finishing, and Packing.</p>
                  </div>
                </div>

                <div className="arch-engine-row">
                  <div className="arch-engine-code" style={{ background: '#fdf4ff', color: '#9333ea' }}>04</div>
                  <div className="arch-engine-info">
                    <h4>Quality Control &amp; Dispatch</h4>
                    <p>Log inspection counts, manage rework cycles, and authorize retail-ready dispatch.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
