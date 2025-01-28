import React, { useState } from 'react';
import '../styles/risk/RiskAssessment.css';

const RiskAssessment = ({ userData }) => {
  const [riskProfile, setRiskProfile] = useState({
    age: '',
    income: '',
    investmentGoal: '',
    riskTolerance: '',
    financialStability: ''
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setRiskProfile(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const calculateRiskScore = () => {
    let score = 0;
    
    // Age factor
    const age = parseInt(riskProfile.age);
    if (age < 30) score += 3;
    else if (age < 45) score += 2;
    else if (age < 60) score += 1;
    else score += 0;

    // Income factor
    const income = parseFloat(riskProfile.income);
    if (income > 100000) score += 3;
    else if (income > 50000) score += 2;
    else if (income > 25000) score += 1;
    else score += 0;

    // Investment Goal
    switch (riskProfile.investmentGoal) {
      case 'growth':
        score += 3;
        break;
      case 'balanced':
        score += 2;
        break;
      case 'preservation':
        score += 1;
        break;
      default:
        score += 0;
    }

    // Risk Tolerance
    switch (riskProfile.riskTolerance) {
      case 'high':
        score += 3;
        break;
      case 'medium':
        score += 2;
        break;
      case 'low':
        score += 1;
        break;
      default:
        score += 0;
    }

    // Financial Stability
    switch (riskProfile.financialStability) {
      case 'stable':
        score += 3;
        break;
      case 'moderate':
        score += 2;
        break;
      case 'unstable':
        score += 1;break;
        default:
          score += 0;
      }
  
      return score;
    };
  
    const getRiskRecommendation = () => {
      const score = calculateRiskScore();
      
      if (score <= 5) return {
        level: 'Conservative',
        description: 'Focus on preserving capital with low-risk investments.',
        allocation: [
          { asset: 'Bonds', percentage: 70 },
          { asset: 'Stocks', percentage: 20 },
          { asset: 'Cash', percentage: 10 }
        ]
      };
  
      if (score <= 10) return {
        level: 'Moderate',
        description: 'Balanced approach with a mix of growth and stability.',
        allocation: [
          { asset: 'Stocks', percentage: 50 },
          { asset: 'Bonds', percentage: 40 },
          { asset: 'Alternatives', percentage: 10 }
        ]
      };
  
      return {
        level: 'Aggressive',
        description: 'Prioritize growth with higher risk tolerance.',
        allocation: [
          { asset: 'Stocks', percentage: 70 },
          { asset: 'Bonds', percentage: 20 },
          { asset: 'Alternatives', percentage: 10 }
        ]
      };
    };
  
    const handleSubmit = (e) => {
      e.preventDefault();
      // Additional logic for storing or processing risk assessment
    };
  
    return (
      <div className="risk-assessment">
        <h1>Risk Assessment</h1>
        
        <div className="risk-grid">
          <div className="card risk-form">
            <h2>Risk Profile Questionnaire</h2>
            <form onSubmit={handleSubmit}>
              <select 
                name="age"
                value={riskProfile.age}
                onChange={handleInputChange}
                required
              >
                <option value="">Select Age Group</option>
                <option value="18-25">18-25</option>
                <option value="26-35">26-35</option>
                <option value="36-45">36-45</option>
                <option value="46-55">46-55</option>
                <option value="56+">56+</option>
              </select>
  
              <select 
                name="income"
                value={riskProfile.income}
                onChange={handleInputChange}
                required
              >
                <option value="">Select Annual Income</option>
                <option value="0-25000">$0 - $25,000</option>
                <option value="25001-50000">$25,001 - $50,000</option>
                <option value="50001-100000">$50,001 - $100,000</option>
                <option value="100001+">$100,001+</option>
              </select>
  
              <select 
                name="investmentGoal"
                value={riskProfile.investmentGoal}
                onChange={handleInputChange}
                required
              >
                <option value="">Select Investment Goal</option>
                <option value="growth">Growth</option>
                <option value="balanced">Balanced</option>
                <option value="preservation">Preservation</option>
              </select>
  
              <select 
                name="riskTolerance"
                value={riskProfile.riskTolerance}
                onChange={handleInputChange}
                required
              >
                <option value="">Select Risk Tolerance</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
  
              <select 
                name="financialStability"
                value={riskProfile.financialStability}
                onChange={handleInputChange}
                required
              >
                <option value="">Select Financial Stability</option>
                <option value="unstable">Unstable</option>
                <option value="moderate">Moderate</option>
                <option value="stable">Stable</option>
              </select>
  
              <button type="submit" className="btn">Assess Risk Profile</button>
            </form>
          </div>
  
          <div className="card risk-recommendation">
            <h2>Risk Assessment Results</h2>
            {calculateRiskScore() > 0 ? (
              <>
                <div className="recommendation-summary">
                  <h3>{getRiskRecommendation().level} Risk Profile</h3>
                  <p>{getRiskRecommendation().description}</p>
                </div>
                <div className="asset-allocation">
                  <h4>Recommended Asset Allocation</h4>
                  {getRiskRecommendation().allocation.map((asset, index) => (
                    <div key={index} className="allocation-item">
                      <span>{asset.asset}</span>
                      <span>{asset.percentage}%</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p>Complete the risk assessment to get personalized recommendations.</p>
            )}
          </div>
        </div>
      </div>
    );
  };
  
  export default RiskAssessment;