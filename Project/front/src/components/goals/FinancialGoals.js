import React, { useState } from 'react';
import '../styles/goals/FinancialGoals.css';

const FinancialGoals = () => {
  const [goals, setGoals] = useState([
    { 
      id: 1, 
      name: 'Emergency Fund', 
      targetAmount: 10000, 
      currentAmount: 0, 
      deadline: '2025-12-31' 
    },
    { 
      id: 2, 
      name: 'Vacation', 
      targetAmount: 5000, 
      currentAmount: 0, 
      deadline: '2025-06-30' 
    }
  ]);

  const [newGoal, setNewGoal] = useState({
    name: '',
    targetAmount: '',
    currentAmount: '',
    deadline: ''
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewGoal(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const addGoal = (e) => {
    e.preventDefault();
    const goalToAdd = {
      ...newGoal,
      id: Date.now(),
      targetAmount: parseFloat(newGoal.targetAmount),
      currentAmount: parseFloat(newGoal.currentAmount)
    };

    setGoals(prev => [...prev, goalToAdd]);
    
    // Reset form
    setNewGoal({
      name: '',
      targetAmount: '',
      currentAmount: '',
      deadline: ''
    });
  };

  const updateGoalProgress = (id, amount) => {
    setGoals(prev => 
      prev.map(goal => 
        goal.id === id 
          ? { ...goal, currentAmount: parseFloat(amount) }
          : goal
      )
    );
  };

  const calculateGoalProgress = (goal) => {
    return Math.min(
      (goal.currentAmount / goal.targetAmount) * 100, 
      100
    ).toFixed(2);
  };

  return (
    <div className="financial-goals">
      <h1>Financial Goals</h1>
      
      <div className="goals-container">
        <div className="card goal-form">
          <h2>Add New Goal</h2>
          <form onSubmit={addGoal}>
            <input 
              type="text"
              name="name"
              placeholder="Goal Name"
              value={newGoal.name}
              onChange={handleInputChange}
              required
            />
            <input 
              type="number"
              name="targetAmount"
              placeholder="Target Amount"
              value={newGoal.targetAmount}
              onChange={handleInputChange}
              required
            />
            <input 
              type="number"
              name="currentAmount"
              placeholder="Current Amount"
              value={newGoal.currentAmount}
              onChange={handleInputChange}
              required
            />
            <input 
              type="date"
              name="deadline"
              value={newGoal.deadline}
              onChange={handleInputChange}
              required
            />
            <button type="submit" className="btn">Create Goal</button>
          </form>
        </div>

        <div className="card goals-list">
          <h2>Your Goals</h2>
          {goals.map((goal) => (
            <div key={goal.id} className="goal-item">
              <div className="goal-header">
                <h3>{goal.name}</h3>
                <span className="goal-deadline">
                  Deadline: {new Date(goal.deadline).toLocaleDateString()}
                </span>
              </div>
              <div className="goal-progress">
                <div 
                  className="progress-bar" 
                  style={{width: `${calculateGoalProgress(goal)}%`}}
                ></div>
              </div>
              <div className="goal-details">
                <span>Target: ${goal.targetAmount}</span>
                <span>Current: ${goal.currentAmount}</span>
                <span>{calculateGoalProgress(goal)}% Complete</span>
              </div>
              <div className="goal-update">
                <input 
                  type="number"
                  placeholder="Update Amount"
                  onChange={(e) => updateGoalProgress(goal.id, e.target.value)}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FinancialGoals;