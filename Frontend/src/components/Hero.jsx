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
              <span>Phase 1 Prototype: Web Interface & Access (E1)</span>
            </div>

            <h1 className="hero-title">
              Garment Manufacturing <span>System</span>
            </h1>

            <p className="hero-description">
              A comprehensive system designed for Prabhat Creations to run the production floor: 
              it tracks orders and batches, decides which production task goes first, ensures batches 
              move through stages sequentially, and records precision quality inspections.
            </p>

            <div className="hero-cta-group">
              <Link to="/signin" className="btn-primary" id="hero-btn-signin">
                <span>Sign In to System</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
              <a href="#workflow" className="btn-outline">
                <span>Explore Workflow</span>
                <span aria-hidden="true">&darr;</span>
              </a>
            </div>

            <div className="hero-meta-strip">
              <div className="hero-meta-item">
                <span className="hero-meta-value">4</span>
                <span className="hero-meta-label">Core Engines (E1-E4)</span>
              </div>
              <div className="hero-meta-item">
                <span className="hero-meta-value">5</span>
                <span className="hero-meta-label">Dedicated Staff Roles</span>
              </div>
              <div className="hero-meta-item">
                <span className="hero-meta-value">4</span>
                <span className="hero-meta-label">Floor Stages (Cut &rarr; Pack)</span>
              </div>
            </div>
          </div>

          {/* Right Column: Engine Architecture Card */}
          <div className="hero-visual-col" id="architecture">
            <div className="hero-visual-card">
              <div className="hero-visual-header">
                <div className="hero-visual-title">
                  <span>Architecture Overview</span>
                </div>
                <div className="status-live-pill">
                  <span className="live-indicator"></span>
                  <span>Four-Engine Model</span>
                </div>
              </div>

              <div className="architecture-engines-list">
                <div className="arch-engine-row">
                  <div className="arch-engine-code">E1</div>
                  <div className="arch-engine-info">
                    <h4>Web Interface (Current Phase)</h4>
                    <p>Clean landing page, role selection routing, forms, and client validation.</p>
                  </div>
                </div>

                <div className="arch-engine-row">
                  <div className="arch-engine-code">E2</div>
                  <div className="arch-engine-info">
                    <h4>Database Management System</h4>
                    <p>Relational tables (Orders, Batches, Stages, Materials, Inspections) with SQL transactions.</p>
                  </div>
                </div>

                <div className="arch-engine-row">
                  <div className="arch-engine-code">E3</div>
                  <div className="arch-engine-info">
                    <h4>Production Logic &amp; Scheduling</h4>
                    <p>Binary heap priority queue ranking tasks by due date and material availability.</p>
                  </div>
                </div>

                <div className="arch-engine-row">
                  <div className="arch-engine-code">E4</div>
                  <div className="arch-engine-info">
                    <h4>Workflow Coordination &amp; Control</h4>
                    <p>Dependency graph, state machine, and concurrency locks preventing race conditions.</p>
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
