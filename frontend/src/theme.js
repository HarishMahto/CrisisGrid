import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#00b4d8',
      light: '#48cae4',
      dark: '#0077b6',
    },
    secondary: {
      main: '#f77f00',
      light: '#fcbf49',
      dark: '#d62828',
    },
    error: { main: '#d62828' },
    warning: { main: '#fcbf49' },
    success: { main: '#2dc653' },
    background: {
      default: '#0d1b2a',
      paper: '#1a2744',
    },
    text: {
      primary: '#e0f7fa',
      secondary: '#90caf9',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", sans-serif',
    h1: { fontWeight: 800 },
    h2: { fontWeight: 700 },
    h3: { fontWeight: 700 },
    h4: { fontWeight: 600 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
  },
  shape: { borderRadius: 16 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          textTransform: 'none',
          fontWeight: 600,
          padding: '10px 24px',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 20,
          backgroundImage: 'linear-gradient(135deg, rgba(26,39,68,0.9) 0%, rgba(13,27,42,0.95) 100%)',
          border: '1px solid rgba(0,180,216,0.15)',
          backdropFilter: 'blur(10px)',
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
          '&:hover': {
            transform: 'translateY(-4px)',
            boxShadow: '0 12px 40px rgba(0,180,216,0.2)',
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 8, fontWeight: 600 },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 12,
            '& fieldset': { borderColor: 'rgba(0,180,216,0.3)' },
            '&:hover fieldset': { borderColor: 'rgba(0,180,216,0.6)' },
          },
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          background: 'linear-gradient(180deg, #0d1b2a 0%, #1a2744 100%)',
          borderRight: '1px solid rgba(0,180,216,0.1)',
        },
      },
    },
  },
});

export default theme;
