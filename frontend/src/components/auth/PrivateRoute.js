import React from 'react';
import { Navigate } from 'react-router-dom';

const PrivateRoute = ({ children }) => {
  // Replace this with your actual authentication check
  const isAuthenticated = true; // For testing purposes
  
  return isAuthenticated ? children : <Navigate to="/login" />;
};

export default PrivateRoute;