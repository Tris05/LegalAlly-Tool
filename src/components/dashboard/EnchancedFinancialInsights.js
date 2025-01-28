import React, { useState, useMemo } from 'react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend
} from 'recharts';
import { 
  TrendingUp, 
  Insights as InsightsIcon, 
  Warning, 
  CheckCircle,
  QueryStats,
  AttachMoney,
  TrendingDown,
  AccountBalance,
  ShowChart,
  Timeline
} from '@mui/icons-material';
import { motion } from 'framer-motion';

interface Insights {
  inflation: number;
  benchmarkReturn: number;
  potentialShortfall: number;
  historicalReturns?: { year: number; return: number }[];
}

interface InvestmentOption {
  type: string;
  risk: 'Low' | 'Medium' | 'High';
  allocation: {
    stocks: number;
    bonds: number;
    cash: number;
  };
  expectedAnnualReturn: number;
}

interface FinancialInsightsProps {
  insights: Insights;
  investmentOptions: InvestmentOption[];
  goalData: {
    investmentType: string;
    targetAmount: number;
    timeframe: number;
  };
}

const ALLOCATION_COLORS = ['#0088FE', '#00C49F', '#FFBB28'];
const RISK_COLORS = {
  'Low': '#4ECDC4',
  'Medium': '#45B7D1',
  'High': '#FF6B6B'
};

const EnhancedFinancialInsights: React.FC<FinancialInsightsProps> = ({ 
  insights, 
  investmentOptions, 
  goalData 
}) => {
  const [activeView, setActiveView] = useState<'allocation' | 'performance'>('allocation');

  const selectedInvestmentOption = useMemo(() => {
    const options = Array.isArray(investmentOptions) ? investmentOptions : [];
    return options.find(
      option => option.type === goalData.investmentType
    ) || options[0];
  }, [investmentOptions, goalData.investmentType]);

  const allocationData = useMemo(() => {
    const allocation = selectedInvestmentOption?.allocation || { 
      stocks: 0, 
      bonds: 0, 
      cash: 0 
    };
    
    return [
      { name: 'Stocks', value: allocation.stocks, description: 'Company ownership' },
      { name: 'Bonds', value: allocation.bonds, description: 'Fixed income securities' },
      { name: 'Cash', value: allocation.cash, description: 'Liquid assets' }
    ];
  }, [selectedInvestmentOption]);

  const insightCards = useMemo(() => {
    const safeInsights = insights || {};
    
    return [
      {
        icon: <QueryStats />,
        title: 'Inflation Impact',
        value: `${safeInsights.inflation || 0}% annually`,
        description: 'Potential erosion of purchasing power',
        trend: (safeInsights.inflation || 0) > 5 ? 'negative' : 'neutral'
      },
      {
        icon: <TrendingUp />,
        title: 'Market Benchmark',
        value: `${safeInsights.benchmarkReturn || 0}% return`,
        description: 'Comparative market performance',
        trend: (safeInsights.benchmarkReturn || 0) > 10 ? 'positive' : 'neutral'
      },
      {
        icon: (safeInsights.potentialShortfall || 0) > 0 
          ? <Warning color="error" /> 
          : <CheckCircle color="success" />,
        title: 'Goal Shortfall',
        value: `₹${(safeInsights.potentialShortfall || 0).toLocaleString()}`,
        description: (safeInsights.potentialShortfall || 0) > 0 
          ? 'Additional funding may be required' 
          : 'Goal projection on track',
        trend: (safeInsights.potentialShortfall || 0) > 0 ? 'negative' : 'positive'
      }
    ];
  }, [insights]);

  // Ensure historicalReturns is an array
  const processedHistoricalReturns = useMemo(() => {
    const returns = insights?.historicalReturns;
    
    // If returns is not an array, return an empty array
    if (!Array.isArray(returns)) {
      return [];
    }

    // If returns is an array but contains only a single number, convert it to an array of objects
    if (returns.length === 1 && typeof returns[0] === 'number') {
      return [{ year: new Date().getFullYear(), return: returns[0] }];
    }

    return returns;
  }, [insights?.historicalReturns]);

  return (
    <motion.div 
      className="enhanced-financial-insights-container"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* Insights Summary */}
      <div className="insights-summary">
        {insightCards.map((card, index) => (
          <motion.div 
            key={card.title} 
            className={`insight-card ${card.trend}-trend`}
            initial={{ x: -50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ 
              type: 'spring', 
              stiffness: 100, 
              delay: index * 0.2 
            }}
          >
            <div className="insight-icon-wrapper">
              {card.icon}
            </div>
            <div className="insight-content">
              <h3>{card.title}</h3>
              <p>{card.value}</p>
              <small>{card.description}</small>
            </div>
          </motion.div>
        ))}
      </div>

      {/* View Toggle */}
      <div className="view-toggles mb-16">
        <button 
          className={`view-toggle ${activeView === 'allocation' ? 'active' : ''}`}
          onClick={() => setActiveView('allocation')}
        >
          <AccountBalance /> Asset Allocation
        </button>
        <button 
          className={`view-toggle ${activeView === 'performance' ? 'active' : ''}`}
          onClick={() => setActiveView('performance')}
        >
          <ShowChart /> Performance History
        </button>
      </div>

      {/* Dynamic Content Area */}
      <div className="dynamic-insights-content">
        {activeView === 'allocation' ? (
          <motion.div 
            className="asset-allocation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <div className="section-header">
              <AttachMoney />
              <h2>Asset Allocation Breakdown</h2>
            </div>
            <div className="allocation-details">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={allocationData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {allocationData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={ALLOCATION_COLORS[index % ALLOCATION_COLORS.length]} 
                      />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value, name, props) => [
                      `${value}%`, 
                      `${name} - ${allocationData.find(d => d.name === name)?.description}`
                    ]}
                    contentStyle={{ 
                      backgroundColor: '#1e293b', 
                      border: 'none',
                      color: '#e2e8f0',
                      borderRadius: '8px',
                      padding: '12px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              
              <div className="investment-strategy-details">
                <div className="option-header">
                  <h3>{selectedInvestmentOption?.type || 'Investment'} Strategy</h3>
                  <div 
                    className="option-risk-indicator"
                    style={{ 
                      backgroundColor: selectedInvestmentOption?.risk 
                        ? RISK_COLORS[selectedInvestmentOption.risk] 
                        : RISK_COLORS['Medium'] 
                    }}
                  >
                    {selectedInvestmentOption?.risk || 'Medium'} Risk
                  </div>
                </div>
                <div className="option-metrics">
                  <div className="metric-card">
                    <Timeline />
                    <div>
                      <small>Expected Annual Return</small>
                      <h4>{selectedInvestmentOption?.expectedAnnualReturn || 0}%</h4>
                    </div>
                  </div>
                  <div className="metric-card">
                    <ShowChart />
                    <div>
                      <small>Volatility</small>
                      <h4>{selectedInvestmentOption?.risk || 'Medium'} Volatility</h4>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            className="performance-history"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <div className="section-header">
              <Timeline />
              <h2>Historical Performance</h2>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={processedHistoricalReturns}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" />
                <YAxis />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1e293b', 
                    border: 'none',
                    color: '#e2e8f0',
                    borderRadius: '8px',
                    padding: '12px'
                  }}
                />
                <Bar dataKey="return" fill="#8884d8">
                  {processedHistoricalReturns.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.return >= 0 ? '#4ECDC4' : '#FF6B6B'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

export default EnhancedFinancialInsights;