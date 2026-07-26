import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#f36f21', dark: '#d9520a', light: '#fff0e7', contrastText: '#ffffff' },
    secondary: { main: '#191919' },
    background: { default: '#f7f7f5', paper: '#ffffff' },
    text: { primary: '#171717', secondary: '#6f6f6b' },
    divider: '#e8e7e3',
  },
  typography: {
    fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h4: { fontWeight: 720, letterSpacing: '-0.035em' },
    h6: { fontWeight: 680, letterSpacing: '-0.015em' },
    button: { textTransform: 'none', fontWeight: 650 },
  },
  shape: { borderRadius: 14 },
  components: {
    MuiCssBaseline: { styleOverrides: { body: { backgroundImage: 'radial-gradient(circle at 92% 2%, rgba(243,111,33,.06), transparent 24%)' } } },
    MuiCard: { styleOverrides: { root: { border: '1px solid #e8e7e3', boxShadow: '0 8px 28px rgba(35,25,16,.045)' } } },
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 10, paddingInline: 18 } } },
    MuiMenuItem: { styleOverrides: { root: { minHeight: 34, fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif', fontSize: 12, lineHeight: 1.35, paddingTop: 7, paddingBottom: 7 } } },
    MuiTableCell: { styleOverrides: { head: { color: '#777771', fontWeight: 650, background: '#fbfbfa' }, root: { borderColor: '#ecebe8' } } },
  },
});
