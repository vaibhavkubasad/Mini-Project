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
              Prabhat Creations — Garment Manufacturing System. An integrated manufacturing
              and production tracking platform designed for commercial apparel operations.
            </p>
          </div>

          <div className="footer-column">
            <h5>Navigation</h5>
            <ul className="footer-links">
              <li><Link to="/">Overview &amp; Home</Link></li>
              <li><a href="/#features">Key Capabilities</a></li>
              <li><a href="/#workflow">Production Workflow</a></li>
              <li><Link to="/signin">Staff Sign In</Link></li>
            </ul>
          </div>

          <div className="footer-column">
            <h5>Portals &amp; Access</h5>
            <ul className="footer-links">
              <li><Link to="/signin">General Manager Workspace</Link></li>
              <li><Link to="/signin">Production Floor Terminal</Link></li>
              <li><Link to="/signin">Quality Assurance Portal</Link></li>
              <li><Link to="/signin">System Administration</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; Prabhat Creations. All rights reserved. Commercial Apparel Manufacturing System.</span>
          <span>Quality &bull; Precision &bull; Reliability</span>
        </div>
      </div>
    </footer>
  );
}
