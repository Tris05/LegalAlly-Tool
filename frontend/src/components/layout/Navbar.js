import React from 'react';
import { AppBar, Toolbar, Typography, IconButton, Avatar, Badge, Box } from '@mui/material';
import { Bell, Settings, Search } from 'lucide-react';
import './styles/Navbar.css';

const Navbar = () => {
  return (
    <AppBar position="static" color="default" elevation={1}>
      <Toolbar>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h6" color="inherit">
            Legal Assistant
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton color="inherit">
            <Search size={20} />
          </IconButton>
          
          <IconButton color="inherit">
            <Badge badgeContent={4} color="error">
              <Bell size={20} />
            </Badge>
          </IconButton>
          
          <IconButton color="inherit">
            <Settings size={20} />
          </IconButton>
          
          <Avatar sx={{ width: 32, height: 32, cursor: 'pointer' }}>U</Avatar>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;