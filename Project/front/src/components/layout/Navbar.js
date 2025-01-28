import React from "react";
import { NavLink } from "react-router-dom";
import '../styles/layout/Navbar.css';

const Navbar = () => {
  return (
    <div className="navbar">
      <div className="navbar-logo">
        <h2>FinanceFlow</h2>
      </div>
      <nav className="navbar-menu">
        <NavLink 
          to="/" 
          className={({ isActive }) => 
            `navbar-link ${isActive ? 'active' : ''}`
          }
        >
          <i className="icon-dashboard"></i>
          Dashboard
        </NavLink>
        <NavLink 
          to="/investments" 
          className={({ isActive }) => 
            `navbar-link ${isActive ? 'active' : ''}`
          }
        >
          <i className="icon-investments"></i>
          Investments
        </NavLink>
        <NavLink 
          to="/budget" 
          className={({ isActive }) => 
            `navbar-link ${isActive ? 'active' : ''}`
          }
        >
          <i className="icon-budget"></i>
          Budget Planner
        </NavLink>
        <NavLink 
          to="/risk-assessment" 
          className={({ isActive }) => 
            `navbar-link ${isActive ? 'active' : ''}`
          }
        >
          <i className="icon-risk"></i>
          Risk Assessment
        </NavLink>
      </nav>
      <div className="navbar-footer">
        <p>© 2025 FinanceFlow</p>
      </div>
    </div>
  );
};

export default Navbar;