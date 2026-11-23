import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const handleNavClick = (anchorId) => {
    setMobileMenuOpen(false);
    if (location.pathname !== '/') {
      // Let Link navigate to / and scroll after render if needed
      return;
    }
    const element = document.getElementById(anchorId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        {/* Logo and Brand Title - Clicking returns to landing page */}
        <Link to="/" className="navbar-brand" title="Return to Prabhat Creations Home">
          <img 
            src="/prabhat_logo.png" 
            alt="Prabhat Creations Logo" 
            className="brand-logo-img" 
          />
          <div className="brand-text">
            <span className="brand-company">Prabhat Creations</span>
            <span className="brand-system">Garment Manufacturing System</span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="navbar-links">
          {location.pathname === '/' ? (
            <>
              <a href="#overview" className="nav-link" onClick={() => handleNavClick('overview')}>
                Overview
              </a>
              <a href="#features" className="nav-link" onClick={() => handleNavClick('features')}>
                Key Features
              </a>
              <a href="#workflow" className="nav-link" onClick={() => handleNavClick('workflow')}>
                How It Works
              </a>
            </>
          ) : (
            <>
              <Link to="/" className="nav-link">
                Home Overview
              </Link>
              <Link to="/signin" className="nav-link">
                Staff Sign In
              </Link>
            </>
          )}
        </nav>

        {/* Action Button */}
        <div className="navbar-actions">
          {location.pathname !== '/signin' && !location.pathname.startsWith('/login') && (
            <Link to="/signin" className="btn-signin-nav" id="btn-nav-signin">
              <span>Sign In</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          )}
          {location.pathname === '/signin' && (
            <Link to="/" className="btn-outline" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }}>
              &larr; Back to Home
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
