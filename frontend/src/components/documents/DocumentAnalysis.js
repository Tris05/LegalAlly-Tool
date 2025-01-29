import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion } from 'framer-motion';
import { FileText, AlertTriangle, Check, Activity } from 'lucide-react';

const DocumentAnalysis = () => {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);

  const onDrop = useCallback(async (acceptedFiles) => {
    setLoading(true);
    try {
      const file = acceptedFiles[0];
      // Here you would typically send the file to your backend
      // Simulated analysis response for demonstration
      const mockAnalysis = {
        summary: 'This document appears to be a legal contract...',
        riskLevel: 'medium',
        keyFindings: [
          'Contains non-compete clause',
          'Arbitration agreement present',
          'Potential GDPR compliance issues'
        ],
        suggestions: [
          'Consider reviewing Section 3.2 for compliance',
          'Add data protection clauses',
          'Clarify termination conditions'
        ]
      };
      
      setTimeout(() => {
        setAnalysis(mockAnalysis);
        setLoading(false);
      }, 2000);
      
    } catch (error) {
      console.error('Error analyzing document:', error);
      setLoading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc', '.docx'],
      'text/plain': ['.txt']
    },
    multiple: false
  });

  const getRiskColor = (level) => {
    const colors = {
      low: 'bg-green-500',
      medium: 'bg-yellow-500',
      high: 'bg-red-500'
    };
    return colors[level] || colors.medium;
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Document Analysis</h1>

      <div {...getRootProps()} className={`
        border-2 border-dashed rounded-lg p-8 text-center cursor-pointer
        transition-colors duration-200
        ${isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300'}
      `}>
        <input {...getInputProps()} />
        <FileText className="w-12 h-12 mx-auto mb-4 text-gray-400" />
        <p className="text-lg mb-2">
          {isDragActive
            ? "Drop your legal document here"
            : "Drag & drop your legal document, or click to select"}
        </p>
        <p className="text-sm text-gray-500">
          Supports PDF, DOC, DOCX, and TXT files
        </p>
      </div>

      {loading && (
        <div className="mt-8 text-center">
          <Activity className="w-8 h-8 mx-auto mb-2 animate-spin text-blue-500" />
          <p className="text-gray-600">Analyzing document...</p>
        </div>
      )}

      {analysis && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 space-y-6"
        >
          {/* Summary Section */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Document Summary</h2>
            <p className="text-gray-700">{analysis.summary}</p>
          </div>

          {/* Risk Assessment */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Risk Assessment</h2>
              <span className={`
                px-4 py-1 rounded-full text-white capitalize
                ${getRiskColor(analysis.riskLevel)}
              `}>
                {analysis.riskLevel} Risk
              </span>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-medium mb-3 flex items-center">
                  <AlertTriangle className="w-5 h-5 mr-2 text-yellow-500" />
                  Key Findings
                </h3>
                <ul className="space-y-2">
                  {analysis.keyFindings.map((finding, index) => (
                    <li key={index} className="flex items-start">
                      <span className="w-1 h-1 rounded-full bg-gray-400 mt-2 mr-2" />
                      {finding}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-medium mb-3 flex items-center">
                  <Check className="w-5 h-5 mr-2 text-green-500" />
                  Suggestions
                </h3>
                <ul className="space-y-2">
                  {analysis.suggestions.map((suggestion, index) => (
                    <li key={index} className="flex items-start">
                      <span className="w-1 h-1 rounded-full bg-gray-400 mt-2 mr-2" />
                      {suggestion}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default DocumentAnalysis;