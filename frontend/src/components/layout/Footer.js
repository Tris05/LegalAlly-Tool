import React from 'react';
import { Box, Typography, Container, Link } from '@mui/material';
import './styles/Footer.css';

const Footer = () => {
  return (
    <Box
      component="footer"
      sx={{
        py: 3,
        px: 2,
        mt: 'auto',
        backgroundColor: 'background.paper',
        borderTop: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Container maxWidth="lg">
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Typography variant="body2" color="text.secondary">
            © {new Date().getFullYear()} Legal Assistant. All rights reserved.
          </Typography>
          
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Link href="#" color="inherit" underline="hover">
              <Typography variant="body2">Privacy Policy</Typography>
            </Link>
            <Link href="#" color="inherit" underline="hover">
              <Typography variant="body2">Terms of Service</Typography>
            </Link>
            <Link href="#" color="inherit" underline="hover">
              <Typography variant="body2">Contact</Typography>
            </Link>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;