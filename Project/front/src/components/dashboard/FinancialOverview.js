import React, { useState, useEffect, useMemo } from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid
} from 'recharts';
import { 
  Timeline, 
  ShowChart, 
  AttachMoney, 
  TrendingUp,
  Savings,
  Analytics,
  DonutLarge,
  Insights
} from '@mui/icons-material';
import { motion } from 'framer-motion';

import FinancialInsights from './EnchancedFinancialInsights';
import InvestmentAllocation from './InvestmentAllocation';

const FinancialOverview = ({ userData, updateUserData }) => {
  const [activeView, setActiveView] = useState('goal');
  const [goalData, setGoalData] = useState({
    startMonth: '',
    startYear: '',
    endMonth: '',
    endYear: '',
    initialAmount: '',
    monthlyContribution: '',
    targetAmount: '',
    investmentType: '',
    riskTolerance: 'moderate'
  });

  const [projectedSavings, setProjectedSavings] = useState([]);
  const [investmentOptions] = useState([
    { type: 'Low Risk', avgReturn: 6, risk: 'Low', allocation: { stocks: 20, bonds: 70, cash: 10 } },
    { type: 'Balanced', avgReturn: 10, risk: 'Medium', allocation: { stocks: 50, bonds: 40, cash: 10 } },
    { type: 'High Growth', avgReturn: 15, risk: 'High', allocation: { stocks: 80, bonds: 15, cash: 5 } }
  ]);

  const [insights, setInsights] = useState({
    inflation: 5,
    benchmarkReturn: 8,
    potentialShortfall: 0
  });

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => currentYear + i);
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June', 
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const calculateProjection = () => {
    const { 
      startMonth, 
      startYear, 
      endMonth, 
      endYear, 
      initialAmount, 
      monthlyContribution, 
      targetAmount,
      investmentType
    } = goalData;

    const validateField = (value, fieldName) => {
      if (value === undefined || value === null || value === '') {
        throw new Error(`${fieldName} is required`);
      }
      return true;
    };

    try {
      validateField(startMonth, 'Start Month');
      validateField(startYear, 'Start Year');
      validateField(endMonth, 'End Month');
      validateField(endYear, 'End Year');
      validateField(initialAmount, 'Initial Amount');
      validateField(monthlyContribution, 'Monthly Contribution');
      validateField(targetAmount, 'Target Amount');
      validateField(investmentType, 'Investment Type');

      const selectedInvestment = investmentOptions.find(
        option => option.type === investmentType
      ) || investmentOptions[1];

      const startMonthIndex = months.indexOf(startMonth);
      const endMonthIndex = months.indexOf(endMonth);
      
      if (startMonthIndex === -1 || endMonthIndex === -1) {
        throw new Error('Invalid month selection');
      }

      const startDate = new Date(startYear, startMonthIndex, 1);
      const endDate = new Date(endYear, endMonthIndex, 1);
      
      const monthsDiff = (endDate.getFullYear() - startDate.getFullYear()) * 12 + 
                         (endDate.getMonth() - startDate.getMonth()) + 1;

      const initialBalance = Number(initialAmount);
      const monthlyContributionAmount = Number(monthlyContribution);
      const targetAmountNum = Number(targetAmount);
      
      if (isNaN(initialBalance) || isNaN(monthlyContributionAmount) || isNaN(targetAmountNum)) {
        throw new Error('Invalid numerical inputs');
      }

      const monthlyReturn = selectedInvestment.avgReturn / 12 / 100;
      const inflationRate = insights.inflation / 12 / 100;

      const projections = [];
      let currentBalance = initialBalance;

      for (let i = 0; i < monthsDiff; i++) {
        currentBalance += monthlyContributionAmount;
        
        const monthlyGrowth = currentBalance * monthlyReturn;
        currentBalance += monthlyGrowth;
        
        const inflationAdjustment = currentBalance * inflationRate;
        currentBalance -= inflationAdjustment;

        projections.push({
          month: months[(startDate.getMonth() + i) % 12],
          year: startDate.getFullYear() + Math.floor((startDate.getMonth() + i) / 12),
          balance: Number(currentBalance.toFixed(2)),
          monthlyContribution: monthlyContributionAmount,
          monthlyReturn: Number(monthlyGrowth.toFixed(2))
        });
      }

      const finalProjection = projections[projections.length - 1];
      const potentialShortfall = Math.max(0, targetAmountNum - finalProjection.balance);

      setProjectedSavings(projections);
      setInsights(prev => ({
        ...prev,
        potentialShortfall
      }));

    } catch (error) {
      alert(error.message);
      console.error('Projection Calculation Error:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setGoalData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleGoalSubmit = (e) => {
    e.preventDefault();
    calculateProjection();
  };

  const goalProgress = useMemo(() => {
    const targetAmount = parseFloat(goalData.targetAmount) || 0;
    const finalProjection = projectedSavings[projectedSavings.length - 1];
    const progress = finalProjection 
      ? (finalProjection.balance / targetAmount) * 100 
      : 0;

    return {
      percentage: Math.min(progress, 100),
      status: progress >= 100 
        ? 'Goal Achieved!' 
        : progress > 75 
        ? 'On Track' 
        : progress > 50 
        ? 'Making Progress' 
        : 'Needs Attention'
    };
  }, [projectedSavings, goalData.targetAmount]);

  return (
    <motion.div 
      className="financial-overview"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="overview-header">
        <div className="view-toggles">
          {[
            { icon: <Timeline />, label: 'Goal', value: 'goal' },
            { icon: <Analytics />, label: 'Insights', value: 'insights' },
            { icon: <DonutLarge />, label: 'Allocation', value: 'allocation' }
          ].map(toggle => (
            <motion.button 
              key={toggle.value}
              className={`view-toggle ${activeView === toggle.value ? 'active' : ''}`}
              onClick={() => setActiveView(toggle.value)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {toggle.icon}
              <span>{toggle.label}</span>
            </motion.button>
          ))}
        </div>
      </div>

      {activeView === 'goal' && (
        <div className="goal-planning-container">
          <motion.div 
            className="goal-setting-card"
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 100 }}
          >
            <h2 className="section-title">Financial Goal Planner</h2>
            <form onSubmit={handleGoalSubmit} className="goal-form">
              <div className="input-grid">
                {[
                  { 
                    name: 'startMonth', 
                    label: 'Start Month', 
                    type: 'select', 
                    options: months 
                  },
                  { 
                    name: 'startYear', 
                    label: 'Start Year', 
                    type: 'select', 
                    options: years 
                  },
                  { 
                    name: 'endMonth', 
                    label: 'End Month', 
                    type: 'select', 
                    options: months 
                  },
                  { 
                    name: 'endYear', 
                    label: 'End Year', 
                    type: 'select', 
                    options: years 
                  }
                ].map(field => (
                  <div key={field.name} className="input-group">
                    <label>{field.label}</label>
                    <select 
                      name={field.name}
                      value={goalData[field.name]}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="">Select {field.label}</option>
                      {field.options.map(option => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className="input-grid">
                {[
                  { 
                    name: 'initialAmount', 
                    label: 'Initial Amount', 
                    type: 'number', 
                    placeholder: 'Starting balance' 
                  },
                  { 
                    name: 'monthlyContribution', 
                    label: 'Monthly Contribution', 
                    type: 'number', 
                    placeholder: 'Monthly savings' 
                  },
                  { 
                    name: 'targetAmount', 
                    label: 'Target Amount', 
                    type: 'number', 
                    placeholder: 'Total goal amount',
                    required: true 
                  },
                  { 
                    name: 'investmentType', 
                    label: 'Investment Type', 
                    type: 'select', 
                    options: investmentOptions.map(option => 
                      `${option.type} (${option.avgReturn}% Avg Return)`
                    ) 
                  }
                ].map(field => (
                  <div key={field.name} className="input-group">
                    <label>{field.label}</label>
                    {field.type === 'select' ? (
                      <select 
                        name={field.name}
                        value={goalData[field.name]}
                        onChange={handleInputChange}
                        required
                      >
                        <option value="">Select {field.label}</option>
                        {field.options.map((option, index) => (
                          <option 
                            key={option} 
                            value={investmentOptions[index].type}
                          >
                            {option}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input 
                        type={field.type} 
                        name={field.name}
                        value={goalData[field.name]}
                        onChange={handleInputChange}
                        placeholder={field.placeholder}
                        required
                      />
                    )}
                  </div>
                ))}
              </div>

              <motion.button 
                type="submit" 
                className="submit-btn"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Calculate Projection
              </motion.button>
            </form>
          </motion.div>

          {projectedSavings.length > 0 && (
            <motion.div 
              className="projection-results"
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 100, delay: 0.2 }}
            >
              <div className="projection-summary">
                {[
                  { 
                    icon: <Savings />, 
                    label: 'Total Savings', 
                    value: `₹${projectedSavings[projectedSavings.length - 1].balance.toLocaleString()}` 
                  },
                  { 
                    icon: <Insights />, 
                    label: 'Goal Progress', 
                    value: `${goalProgress.percentage.toFixed(2)}%` 
                  },
                  { 
                    icon: <ShowChart />, 
                    label: 'Status', 
                    value: goalProgress.status 
                  }
                ].map((card, index) => (
                  <motion.div 
                    key={card.label} 
                    className="summary-card"
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ 
                      type: 'spring', 
                      stiffness: 100, 
                      delay: index * 0.1 
                    }}
                  >
                    {card.icon}
                    <div className="summary-details">
                      <span>{card.label}</span>
                      <strong>{card.value}</strong>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      )}

      {activeView === 'insights' && (
        <FinancialInsights 
          insights={insights}
          investmentOptions={investmentOptions}
          goalData={goalData}
        />
      )}
      
      {activeView === 'allocation' && (
        <InvestmentAllocation 
          investmentOptions={investmentOptions}
        />
      )}

      {projectedSavings.length > 0 && (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={projectedSavings}>
            <CartesianGrid 
              strokeDasharray="3 3" 
              stroke="rgba(255,255,255,0.1)" 
            />
            <XAxis 
              dataKey="month" 
              stroke="rgba(255,255,255,0.6)" 
            />
            <YAxis 
              stroke="rgba(255,255,255,0.6)" 
              tickFormatter={(value) => `₹${value.toLocaleString()}`}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#1e293b', 
                border: 'none',
                color: '#e2e8f0' 
              }}
              labelStyle={{ color: '#fff' }}
            />
            <Line 
              type="monotone" 
              dataKey="balance" 
              stroke="#4ECDC4" 
              strokeWidth={3}
              dot={{ r: 5, fill: '#4ECDC4' }}
            />
            <Line 
              type="monotone" 
              dataKey="monthlyContribution" 
              stroke="#FF6B6B"
              strokeWidth={2}
              dot={{ r: 4, fill: '#FF6B6B' }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </motion.div>
  );
};

export default FinancialOverview;