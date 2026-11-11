import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <Link to="/" title="Prabhat Creations Home">
              <img 
                src="/prabhat_logo.png" 
                alt="Prabhat Creations Logo" 
                className="brand-logo-img footer-logo" 
              />
            </Link>
            <p>
              Prabhat Creations — Garment Manufacturing System. An integrated production
              floor tracking and priority scheduling system built with a Four-Engine architecture.
            </p>
          </div>

          <div className="footer-column">
            <h5>Navigation</h5>
            <ul className="footer-links">
              <li><Link to="/">Overview &amp; Home</Link></li>
              <li><a href="/#features">System Features</a></li>
              <li><a href="/#workflow">Production Workflow</a></li>
              <li><Link to="/signin">Role Selection &amp; Sign In</Link></li>
            </ul>
          </div>

          <div className="footer-column">
            <h5>Phase 1 Prototype Info</h5>
            <ul className="footer-links">
              <li><span style={{ color: '#64748b' }}>Status: Phase 1 (Web Interface - E1)</span></li>
              <li><span style={{ color: '#64748b' }}>Frontend: React &amp; React Router</span></li>
              <li><span style={{ color: '#64748b' }}>Team: Four-Engine Project Team</span></li>
              <li><span style={{ color: '#64748b' }}>Next: Phase 2 Database (E2)</span></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; {new Date().getFullYear()} Prabhat Creations. All rights reserved.</span>
          <span>Garment Manufacturing System — Four-Engine Project Team</span>
        </div>
      </div>
    </footer>
  );
}
