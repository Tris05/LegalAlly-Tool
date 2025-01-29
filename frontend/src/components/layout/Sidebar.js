import React from 'react';
import { Box, Drawer, List, ListItem, ListItemIcon, ListItemText, Typography, Divider } from '@mui/material';
import './styles/Sidebar.css';
import { 
  Layout,
  FileText, 
  Upload,
  GitCompare,
  FileCheck,
  ShieldAlert,
  BookOpen,
  Library,
  Search
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const menuItems = [
    { title: 'Dashboard', icon: Layout, path: '/dashboard' },
    { title: 'Document Analysis', icon: FileText, path: '/document-analysis' },
    { title: 'Document Upload', icon: Upload, path: '/document-upload' },
    { title: 'Document Comparison', icon: GitCompare, path: '/document-comparison' },
    { title: 'Contract Analyzer', icon: FileCheck, path: '/contract-analyzer' },
    { title: 'Risk Assessment', icon: ShieldAlert, path: '/risk-assessment' },
    { title: 'Case Law Library', icon: Library, path: '/case-law-library' },
    { title: 'Legal Search', icon: Search, path: '/legal-search' }
  ];

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: 240,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: 240,
          boxSizing: 'border-box',
        },
      }}
    >
      <Box sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
          Legal AI
        </Typography>
      </Box>
      <Divider />
      <List>
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <ListItem
              button
              key={item.title}
              onClick={() => navigate(item.path)}
              selected={location.pathname === item.path}
              sx={{
                '&.Mui-selected': {
                  backgroundColor: 'primary.light',
                  '&:hover': {
                    backgroundColor: 'primary.light',
                  },
                },
              }}
            >
              <ListItemIcon>
                <Icon size={20} />
              </ListItemIcon>
              <ListItemText primary={item.title} />
            </ListItem>
          );
        })}
      </List>
    </Drawer>
  );
};

export default Sidebar;