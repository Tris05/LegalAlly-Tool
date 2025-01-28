import React from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';

// Import components
import Navbar from './components/layout/Navbar';
import FinancialOverview from './components/dashboard/FinancialOverview';
import InvestmentAnalyzer from './components/investments/InvestmentAnalyzer';
import BudgetPlanner from './components/budget/BudgetPlanner';
import RiskAssessment from './components/risk/RiskAssessment';
import FinancialGoals from './components/goals/FinancialGoals';

// Import styles
import './styles/global/Dashboard.css';

const App = () => {
  // Global state management
  const [userData, setUserData] = React.useState({
    income: 0,
    expenses: 0,
    investments: [],
    goals: []
  });

  const updateUserData = (newData) => {
    setUserData(prevData => ({
      ...prevData,
      ...newData
    }));
  };

  return (
    <Router>
      <div className="app-container">
        <div className="app-layout">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route 
                path="/" 
                element={
                  <FinancialOverview 
                    userData={userData} 
                    updateUserData={updateUserData} 
                  />
                } 
              />
              <Route 
                path="/investments" 
                element={
                  <InvestmentAnalyzer 
                    userData={userData} 
                    updateUserData={updateUserData} 
                  />
                } 
              />
              <Route 
                path="/budget" 
                element={
                  <BudgetPlanner 
                    userData={userData} 
                    updateUserData={updateUserData} 
                  />
                } 
              />
              <Route 
                path="/risk-assessment" 
                element={
                  <RiskAssessment 
                    userData={userData} 
                  />
                } 
              />
              <Route 
                path="/financial-goals" 
                element={
                  <FinancialGoals 
                    userData={userData} 
                    updateUserData={updateUserData} 
                  />
                } 
              />
            </Routes>
          </main>
        </div>
      </div>
    </Router>
  );
};

export default App;