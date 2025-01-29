import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './styles/App.css';

// Layout components
import Navbar from './components/layout/Navbar';
import Sidebar from './components/layout/Sidebar';
import Footer from './components/layout/Footer';

// Auth components
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import PrivateRoute from './components/auth/PrivateRoute';

// Main feature components
import Dashboard from './components/dashboard/Dashboard';
import DocumentAnalysis from './components/documents/DocumentAnalysis';
import DocumentUpload from './components/documents/DocumentUpload';
import DocumentComparison from './components/documents/DocumentComparison';
import ContractAnalyzer from './components/contracts/ContractAnalyzer';
import RiskAssessment from './components/contracts/RiskAssessment';
import ClauseLibrary from './components/contracts/ClauseLibrary';
import CaseLawLibrary from './components/library/CaseLawLibrary';
import PrecedentSearch from './components/library/PrecedentSearch';
import LegalSearch from './components/search/LegalSearch';

// Context
import { AuthProvider } from './context/AuthContext';
import { LegalDataProvider } from './context/LegalDataContext';

const Layout = ({ children }) => (
  <div className="flex">
    <Sidebar />
    <div className="flex-1">
      <Navbar />
      <main className="p-6">
        {children}
      </main>
      <Footer />
    </div>
  </div>
);

const ProtectedRoute = ({ children }) => {
  // Add your authentication logic here
  const isAuthenticated = true; // Replace with your actual auth check
  
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  return <Layout>{children}</Layout>;
};

const App = () => {
  return (
    <Router>
      <AuthProvider>
        <LegalDataProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Navigate to="/login" />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected Routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/document-analysis" element={
              <ProtectedRoute>
                <DocumentAnalysis />
              </ProtectedRoute>
            } />
            <Route path="/document-upload" element={
              <ProtectedRoute>
                <DocumentUpload />
              </ProtectedRoute>
            } />
            <Route path="/document-comparison" element={
              <ProtectedRoute>
                <DocumentComparison />
              </ProtectedRoute>
            } />
            <Route path="/contract-analyzer" element={
              <ProtectedRoute>
                <ContractAnalyzer />
              </ProtectedRoute>
            } />
            <Route path="/risk-assessment" element={
              <ProtectedRoute>
                <RiskAssessment />
              </ProtectedRoute>
            } />
            <Route path="/clause-library" element={
              <ProtectedRoute>
                <ClauseLibrary />
              </ProtectedRoute>
            } />
            <Route path="/case-law-library" element={
              <ProtectedRoute>
                <CaseLawLibrary />
              </ProtectedRoute>
            } />
            <Route path="/precedent-search" element={
              <ProtectedRoute>
                <PrecedentSearch />
              </ProtectedRoute>
            } />
            <Route path="/legal-search" element={
              <ProtectedRoute>
                <LegalSearch />
              </ProtectedRoute>
            } />
          </Routes>
        </LegalDataProvider>
      </AuthProvider>
    </Router>
  );
};

export default App;