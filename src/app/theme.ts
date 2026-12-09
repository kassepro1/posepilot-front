import { createTheme } from '@mui/material/styles'

// PosePilot : seul fichier où une couleur s'écrit en dur (AC-32). Détail : plan 003 §2.
const primary = { main: '#5B2D8B', dark: '#47236D', light: '#F4EFF9', contrastText: '#FFFFFF' }
const border = '#E5E7EB'

export const theme = createTheme({
  palette: {
    primary,
    error: { main: '#B42318' }, // 6,5:1 sur blanc
    warning: { main: '#F28C28' }, // uniquement la bordure du badge « À planifier »
    background: { default: '#FFFFFF', paper: '#FFFFFF' },
    text: { primary: '#1A1A2E', secondary: '#555566', disabled: '#9CA3AF' },
    divider: border,
    grey: { 50: '#F8F9FA', 100: '#F3F4F6' },
  },
  shape: { borderRadius: 6 },
  typography: {
    fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
    fontWeightMedium: 500,
    fontWeightBold: 600,
    h1: { fontSize: '1.625rem', fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1.2 },
    h2: { fontSize: '1.0625rem', fontWeight: 600, lineHeight: 1.4, marginBottom: 12 },
    body1: { fontSize: '0.9375rem', lineHeight: 1.5 },
    body2: { fontSize: '0.875rem' },
    button: { textTransform: 'none', fontWeight: 500 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        ':focus-visible': { outline: `2px solid ${primary.main}`, outlineOffset: 2 },
        '.num': { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' },
      },
    },
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiAppBar: { defaultProps: { elevation: 0, color: 'inherit', position: 'static' } },
    MuiPaper: { defaultProps: { elevation: 0 } },
    MuiTextField: {
      defaultProps: {
        size: 'small',
        fullWidth: true,
        slotProps: { inputLabel: { shrink: true }, select: { native: true } },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: border, fontSize: '0.875rem' },
        head: ({ theme }) => ({ fontWeight: 500, color: theme.palette.text.secondary, backgroundColor: theme.palette.grey[50] }),
      },
    },
    MuiChip: { defaultProps: { size: 'small' }, styleOverrides: { root: { borderRadius: 4, fontWeight: 500 } } },
    MuiAlert: { styleOverrides: { root: { alignItems: 'center' } } },
  },
})
