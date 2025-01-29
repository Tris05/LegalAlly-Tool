import React, { useState, useEffect } from 'react';
import './styles/Dashboard.css';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Button,
  Container,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Divider
} from '@mui/material';
import {
  FileText,
  Search,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  Scale,
  BookOpen,
  Library,
  GitCompare,
  FileCheck,
  ShieldAlert
} from 'lucide-react';

const Dashboard = () => {
  const [stats, setStats] = useState({
    documentsAnalyzed: 0,
    activeSearches: 0,
    riskAlerts: 0,
    recentActivities: []
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      const mockData = {
        documentsAnalyzed: 156,
        activeSearches: 23,
        riskAlerts: 5,
        recentActivities: [
          {
            id: 1,
            type: 'document',
            title: 'Employment Contract Analysis',
            timestamp: '2 hours ago',
            status: 'completed'
          },
          {
            id: 2,
            type: 'search',
            title: 'GDPR Compliance Research',
            timestamp: '3 hours ago',
            status: 'in_progress'
          },
          {
            id: 3,
            type: 'risk',
            title: 'Non-Compete Clause Alert',
            timestamp: '5 hours ago',
            status: 'attention'
          }
        ]
      };
      setStats(mockData);
    };

    fetchDashboardData();
  }, []);

  const features = [
    {
      title: "Document Analysis",
      icon: FileText,
      description: "AI-powered legal document analysis",
      path: "/document-analysis"
    },
    {
      title: "Contract Analyzer",
      icon: FileCheck,
      description: "Automated contract review and risk assessment",
      path: "/contract-analyzer"
    },
    {
      title: "Risk Assessment",
      icon: ShieldAlert,
      description: "Identify and analyze legal risks",
      path: "/risk-assessment"
    },
    {
      title: "Case Law Library",
      icon: Library,
      description: "Access comprehensive legal resources",
      path: "/case-law-library"
    },
    {
      title: "Document Comparison",
      icon: GitCompare,
      description: "Compare and analyze legal documents",
      path: "/document-comparison"
    },
    {
      title: "Precedent Search",
      icon: BookOpen,
      description: "Search relevant legal precedents",
      path: "/precedent-search"
    }
  ];

  const getActivityIcon = (type) => {
    switch (type) {
      case 'document':
        return <FileText size={20} />;
      case 'search':
        return <Search size={20} />;
      case 'risk':
        return <AlertTriangle size={20} />;
      default:
        return <Clock size={20} />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'success.main';
      case 'in_progress':
        return 'info.main';
      case 'attention':
        return 'warning.main';
      default:
        return 'text.secondary';
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h4" component="h1" fontWeight="bold">
          Legal Assistant Dashboard
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<FileText size={20} />}
          >
            New Analysis
          </Button>
          <Button
            variant="contained"
            color="success"
            startIcon={<Search size={20} />}
          >
            Legal Search
          </Button>
        </Box>
      </Box>

      {/* Stats Grid */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Paper elevation={2} sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="subtitle2" color="text.secondary">
                Documents Analyzed
              </Typography>
              <FileText size={20} />
            </Box>
            <Typography variant="h4" sx={{ mt: 2, mb: 1 }}>
              {stats.documentsAnalyzed}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              +12% from last month
            </Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Paper elevation={2} sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="subtitle2" color="text.secondary">
                Active Searches
              </Typography>
              <Search size={20} />
            </Box>
            <Typography variant="h4" sx={{ mt: 2, mb: 1 }}>
              {stats.activeSearches}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Active research queries
            </Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Paper elevation={2} sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="subtitle2" color="text.secondary">
                Risk Alerts
              </Typography>
              <AlertTriangle size={20} color="warning" />
            </Box>
            <Typography variant="h4" sx={{ mt: 2, mb: 1 }}>
              {stats.riskAlerts}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Require attention
            </Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Paper elevation={2} sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="subtitle2" color="text.secondary">
                Compliance Score
              </Typography>
              <Scale size={20} color="success" />
            </Box>
            <Typography variant="h4" sx={{ mt: 2, mb: 1 }}>
              92%
            </Typography>
            <Typography variant="caption" color="text.secondary">
              +3% improvement
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Features Grid */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {features.map((feature, index) => {
          const IconComponent = feature.icon;
          return (
            <Grid item xs={12} sm={6} md={4} key={index}>
              <Paper
                elevation={2}
                sx={{
                  p: 2,
                  height: '100%',
                  transition: 'box-shadow 0.3s',
                  '&:hover': { boxShadow: 6 },
                  cursor: 'pointer'
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6">{feature.title}</Typography>
                  <IconComponent size={24} />
                </Box>
                <Typography color="text.secondary" sx={{ mb: 2 }}>
                  {feature.description}
                </Typography>
                <Button
                  color="primary"
                  endIcon={<ArrowUpRight size={20} />}
                  sx={{ textTransform: 'none' }}
                >
                  Access Feature
                </Button>
              </Paper>
            </Grid>
          );
        })}
      </Grid>

      {/* Recent Activity */}
      <Paper elevation={2} sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Recent Activity
        </Typography>
        <List sx={{ maxHeight: 400, overflow: 'auto' }}>
          {stats.recentActivities.map((activity, index) => (
            <React.Fragment key={activity.id}>
              {index > 0 && <Divider />}
              <ListItem
                sx={{
                  py: 2,
                  '&:hover': { bgcolor: 'action.hover' }
                }}
              >
                <ListItemIcon>
                  <Box
                    sx={{
                      p: 1,
                      borderRadius: '50%',
                      bgcolor: 'background.paper',
                      color: getStatusColor(activity.status)
                    }}
                  >
                    {getActivityIcon(activity.type)}
                  </Box>
                </ListItemIcon>
                <ListItemText
                  primary={activity.title}
                  secondary={activity.timestamp}
                />
                <ListItemSecondaryAction>
                  <IconButton edge="end">
                    <ArrowUpRight size={20} />
                  </IconButton>
                </ListItemSecondaryAction>
              </ListItem>
            </React.Fragment>
          ))}
        </List>
      </Paper>
    </Container>
  );
};

export default Dashboard;