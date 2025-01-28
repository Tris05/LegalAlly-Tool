import React, { useState } from 'react';
import '../styles/budget/BudgetPlanner.css';

const BudgetPlanner = ({ userData, updateUserData }) => {
  const [budgetCategories, setBudgetCategories] = useState([
    { name: 'Housing', budgeted: 0, actual: 0 },
    { name: 'Transportation', budgeted: 0, actual: 0 },
    { name: 'Food', budgeted: 0, actual: 0 },
    { name: 'Utilities', budgeted: 0, actual: 0 },
    { name: 'Entertainment', budgeted: 0, actual: 0 },
    { name: 'Savings', budgeted: 0, actual: 0 }
  ]);

  const [newCategory, setNewCategory] = useState('');

  const handleBudgetChange = (index, field, value) => {
    const updatedCategories = [...budgetCategories];
    updatedCategories[index][field] = parseFloat(value);
    setBudgetCategories(updatedCategories);
  };

  const addCustomCategory = (e) => {
    e.preventDefault();
    if (newCategory.trim()) {
      setBudgetCategories([
        ...budgetCategories, 
        { name: newCategory, budgeted: 0, actual: 0 }
      ]);
      setNewCategory('');
    }
  };

  const calculateTotalBudgeted = () => {
    return budgetCategories.reduce((total, cat) => total + cat.budgeted, 0);
  };

  const calculateTotalActual = () => {
    return budgetCategories.reduce((total, cat) => total + cat.actual, 0);
  };

  const saveBudget = () => {
    updateUserData({
      budgetCategories: budgetCategories
    });
  };

  return (
    <div className="budget-planner">
      <h1>Budget Planner</h1>
      
      <div className="budget-overview">
        <div className="card budget-summary">
          <h2>Budget Summary</h2>
          <div className="summary-item">
            <span>Total Budgeted</span>
            <span>${calculateTotalBudgeted().toFixed(2)}</span>
          </div>
          <div className="summary-item">
            <span>Total Actual Spending</span>
            <span>${calculateTotalActual().toFixed(2)}</span>
          </div>
          <div className="summary-item budget-difference">
            <span>Difference</span>
            <span>
              ${(calculateTotalBudgeted() - calculateTotalActual()).toFixed(2)}
            </span>
          </div>
        </div>

        <div className="card budget-categories">
          <h2>Budget Categories</h2>
          {budgetCategories.map((category, index) => (
            <div key={index} className="category-row">
              <span className="category-name">{category.name}</span>
              <input 
                type="number"
                placeholder="Budgeted"
                value={category.budgeted}
                onChange={(e) => handleBudgetChange(index, 'budgeted', e.target.value)}
              />
              <input 
                type="number"
                placeholder="Actual"
                value={category.actual}
                onChange={(e) => handleBudgetChange(index, 'actual', e.target.value)}
              />
            </div>
          ))}

          <form onSubmit={addCustomCategory} className="add-category">
            <input 
              type="text"
              placeholder="New Category Name"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
            />
            <button type="submit" className="btn">Add Category</button>
          </form>

          <button onClick={saveBudget} className="btn save-budget">
            Save Budget
          </button>
        </div>
      </div>
    </div>
  );
};

export default BudgetPlanner;