import React, { createContext, useState, useContext } from 'react';

const LegalDataContext = createContext(null);

export const useLegalData = () => {
  const context = useContext(LegalDataContext);
  if (!context) {
    throw new Error('useLegalData must be used within a LegalDataProvider');
  }
  return context;
};

export const LegalDataProvider = ({ children }) => {
  const [documents, setDocuments] = useState([]);
  const [searchHistory, setSearchHistory] = useState([]);
  const [recentAnalyses, setRecentAnalyses] = useState([]);

  const addDocument = (document) => {
    setDocuments(prev => [...prev, document]);
  };

  const addSearchEntry = (search) => {
    setSearchHistory(prev => [...prev, search]);
  };

  const addAnalysis = (analysis) => {
    setRecentAnalyses(prev => [...prev, analysis]);
  };

  const value = {
    documents,
    searchHistory,
    recentAnalyses,
    addDocument,
    addSearchEntry,
    addAnalysis
  };

  return (
    <LegalDataContext.Provider value={value}>
      {children}
    </LegalDataContext.Provider>
  );
};