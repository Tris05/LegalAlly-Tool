import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Timeline, 
  ShowChart, 
  MoneyOff, 
  Security, 
  TrendingUp,
  PieChart as PieChartIcon,
  Info,
  BarChart,
  AccountBalance
} from '@mui/icons-material';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip as RechartTooltip,
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis
} from 'recharts';

// Enhanced color palette
const ALLOCATION_COLORS = {
  stocks: '#0088FE',
  bonds: '#00C49F',
  cash: '#FFBB28',
  alternativeInvestments: '#FF6384'
};

// Asset descriptions
const ASSET_DESCRIPTIONS = {
  stocks: 'Represents ownership in companies with growth potential',
  bonds: 'Fixed-income securities providing stable returns',
  cash: 'Liquid assets and cash equivalents for flexibility',
  alternativeInvestments: 'Diversification through non-traditional assets'
};

// Extended investment strategies
const INVESTMENT_STRATEGIES = [
  { 
    type: 'Conservative', 
    risk: 'Low',
    avgReturn: 4.5,
    allocation: { 
      stocks: 20, 
      bonds: 70, 
      cash: 10,
      alternativeInvestments: 0 
    },
    description: 'Prioritizes capital preservation with minimal risk exposure.'
  },
  { 
    type: 'Balanced', 
    risk: 'Medium',
    avgReturn: 7.2,
    allocation: { 
      stocks: 50, 
      bonds: 40, 
      cash: 5,
      alternativeInvestments: 5 
    },
    description: 'Balanced approach with moderate growth potential.'
  },
  { 
    type: 'Aggressive', 
    risk: 'High',
    avgReturn: 10.5,
    allocation: { 
      stocks: 75, 
      bonds: 15, 
      cash: 2,
      alternativeInvestments: 8 
    },
    description: 'Focused on maximizing long-term growth with higher risk tolerance.'
  }
];

const InvestmentAllocation = () => {
  const [selectedOption, setSelectedOption] = useState(INVESTMENT_STRATEGIES[1]);
  const [showDetailView, setShowDetailView] = useState('pie');

  const getAssetDescription = (assetKey: string) => {
    return ASSET_DESCRIPTIONS[assetKey] || '';
  };

  const pieData = useMemo(() => {
    return Object.entries(selectedOption.allocation)
      .filter(([_, value]) => value > 0)
      .map(([key, value]) => ({
        name: key.charAt(0).toUpperCase() + key.slice(1),
        value,
        color: ALLOCATION_COLORS[key],
        description: getAssetDescription(key)
      }));
  }, [selectedOption]);

  const renderRiskIcon = (risk: string) => {
    const riskIcons = {
      'Low': <MoneyOff color="success" />,
      'Medium': <Security color="warning" />,
      'High': <TrendingUp color="error" />
    };
    return riskIcons[risk] || null;
  };

  const barChartData = pieData.map(item => ({
    ...item,
    fullName: item.name,
    name: item.name.substring(0, 3)
  }));

  return (
    <motion.div 
      className="investment-allocation-container"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="investment-strategy-selector">
        <div className="section-header">
          <PieChartIcon />
          <h2>Investment Strategy Comparison</h2>
        </div>
        <div className="strategy-buttons">
          {INVESTMENT_STRATEGIES.map(option => (
            <motion.button
              key={option.type}
              className={`strategy-btn ${selectedOption === option ? 'active' : ''}`}
              onClick={() => setSelectedOption(option)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Timeline />
              <span>{option.type}</span>
            </motion.button>
          ))}
        </div>
      </div>

      <div className="view-toggle-container">
        <div className="view-toggles">
          <button 
            className={`view-toggle ${showDetailView === 'pie' ? 'active' : ''}`}
            onClick={() => setShowDetailView('pie')}
          >
            <PieChartIcon />
            Pie Chart
          </button>
          <button 
            className={`view-toggle ${showDetailView === 'bar' ? 'active' : ''}`}
            onClick={() => setShowDetailView('bar')}
          >
            <BarChart />
            Bar Chart
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {selectedOption && (
          <motion.div 
            key={selectedOption.type}
            className="investment-option-details"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <div className="option-header">
              <h3>{selectedOption.type} Strategy</h3>
              <div className="option-risk-indicator">
                {renderRiskIcon(selectedOption.risk)}
                <span>{selectedOption.risk} Risk</span>
              </div>
            </div>
            
            <div className="option-metrics">
              <div className="metric-card">
                <ShowChart />
                <div>
                  <h4>Average Return</h4>
                  <p>{selectedOption.avgReturn}% annually</p>
                </div>
              </div>
              
              <div className="metric-card">
                <AccountBalance />
                <div>
                  <h4>Strategy Description</h4>
                  <p>{selectedOption.description}</p>
                </div>
              </div>
            </div>

            <div className="allocation-breakdown">
              <h4>Asset Allocation</h4>
              <ResponsiveContainer width="100%" height={300}>
                {showDetailView === 'pie' ? (
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={120}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {pieData.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={entry.color} 
                        />
                      ))}
                    </Pie>
                    <RechartTooltip 
                      formatter={(value, name, props) => [
                        `${value}%`, 
                        `${name} - ${pieData.find(d => d.name === name)?.description}`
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
                ) : (
                  <RechartsBarChart data={barChartData}>
                    <XAxis dataKey="name" />
                    <YAxis />
                    <RechartTooltip 
                      formatter={(value, name, props) => [
                        `${value}%`, 
                        `${props.payload.fullName} - ${props.payload.description}`
                      ]}
                      contentStyle={{ 
                        backgroundColor: '#1e293b', 
                        border: 'none',
                        color: '#e2e8f0',
                        borderRadius: '8px',
                        padding: '12px'
                      }}
                    />
                    <Bar dataKey="value" fill="#8884d8">
                      {barChartData.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={entry.color} 
                        />
                      ))}
                    </Bar>
                  </RechartsBarChart>
                )}
              </ResponsiveContainer>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default InvestmentAllocation;