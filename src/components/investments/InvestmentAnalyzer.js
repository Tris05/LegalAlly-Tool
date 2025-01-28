import React, { useState } from 'react';
import '../styles/investments/InvestmentAnalyzer.css';

const InvestmentAnalyzer = ({ userData, updateUserData }) => {
  const [investment, setInvestment] = useState({
    name: '',
    amount: '',
    expectedReturn: '',
    riskLevel: ''
  });

  const [investments, setInvestments] = useState([]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setInvestment(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const addInvestment = (e) => {
    e.preventDefault();
    const newInvestment = {
      ...investment,
      amount: parseFloat(investment.amount),
      expectedReturn: parseFloat(investment.expectedReturn)
    };
    
    setInvestments(prev => [...prev, newInvestment]);
    updateUserData({
      investments: [...userData.investments || [], newInvestment]
    });

    // Reset form
    setInvestment({
      name: '',
      amount: '',
      expectedReturn: '',
      riskLevel: ''
    });
  };

  const calculateTotalInvestment = () => {
    return investments.reduce((total, inv) => total + inv.amount, 0);
  };

  const calculateAverageReturn = () => {
    if (investments.length === 0) return 0;
    const avgReturn = investments.reduce((total, inv) => total + inv.expectedReturn, 0) / investments.length;
    return avgReturn;
  };

  const getRiskAnalysis = () => {
    const totalInvestment = calculateTotalInvestment();
    const diversificationScore = investments.length > 3 ? 'Good' : 
      investments.length > 1 ? 'Moderate' : 'Poor';

    return {
      totalInvestment,
      diversificationScore,
      averageReturn: calculateAverageReturn()
    };
  };

  return (
    <div className="investment-analyzer">
      <h1>Investment Analyzer</h1>
      
      <div className="investment-grid">
        <div className="card investment-form">
          <h2>Add Investment</h2>
          <form onSubmit={addInvestment}>
            <input 
              type="text"
              name="name"
              placeholder="Investment Name"
              value={investment.name}
              onChange={handleInputChange}
              required
            />
            <input 
              type="number"
              name="amount"
              placeholder="Investment Amount"
              value={investment.amount}
              onChange={handleInputChange}
              required
            />
            <input 
              type="number"
              name="expectedReturn"
              placeholder="Expected Return (%)"
              value={investment.expectedReturn}
              onChange={handleInputChange}
              required
            />
            <select 
              name="riskLevel"
              value={investment.riskLevel}
              onChange={handleInputChange}
              required
            >
              <option value="">Select Risk Level</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <button type="submit" className="btn">Add Investment</button>
          </form>
        </div>

        <div className="card investment-summary">
          <h2>Investment Summary</h2>
          <div className="investment-list">
            {investments.map((inv, index) => (
              <div key={index} className="investment-item">
                <span>{inv.name}</span>
                <span>${inv.amount}</span>
                <span>{inv.expectedReturn}%</span>
                <span>{inv.riskLevel}</span>
              </div>
            ))}
          </div>
          <div className="investment-analysis">
            <div className="summary-item">
              <span>Total Investment</span>
              <span>${getRiskAnalysis().totalInvestment.toFixed(2)}</span>
            </div>
            <div className="summary-item">
              <span>Average Return</span>
              <span>{getRiskAnalysis().averageReturn.toFixed(2)}%</span>
            </div>
            <div className="summary-item">
              <span>Diversification</span>
              <span>{getRiskAnalysis().diversificationScore}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvestmentAnalyzer;