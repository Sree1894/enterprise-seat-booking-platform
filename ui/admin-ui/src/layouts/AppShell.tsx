import { ReactNode, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Apartment, ChairAlt, ChevronLeft, ChevronRight, Dashboard, Domain, Hub, Layers, Logout, Menu, Settings, SyncAlt, Workspaces } from '@mui/icons-material';
import { AppBar, Avatar, Box, Button, Drawer, FormControl, IconButton, InputLabel, List, ListItemButton, ListItemIcon, ListItemText, MenuItem, Select, Toolbar, Tooltip, Typography } from '@mui/material';
import { useGlobalLocation } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';

const expandedDrawerWidth = 232;
const collapsedDrawerWidth = 76;
const groups = [
  { label: 'Workplace', items: [
    { to: '/', label: 'Overview', icon: <Dashboard /> },
    { to: '/workplaces', label: 'Locations', icon: <Domain /> },
    { to: '/seats', label: 'Seat inventory', icon: <ChairAlt /> },
    { to: '/odcs', label: 'ODCs', icon: <Hub /> },
  ] },
  { label: 'Operations', items: [
    { to: '/organizations', label: 'Organizations', icon: <Apartment /> },
    { to: '/allocations', label: 'Project allocations', icon: <Workspaces /> },
    { to: '/floor-map-designer', label: 'Floor Map Designer', icon: <Layers /> },
    { to: '/operations', label: 'HR sync & audit', icon: <SyncAlt /> },
  ] },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false); const [collapsed, setCollapsed] = useState(false); const location = useLocation();
  const globalLocation = useGlobalLocation();
  const auth = useAuth();
  const navigation = (compact = false) => <Box sx={{ height: '100%', bgcolor: '#fff', p: compact ? 1.25 : 2, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: compact ? 'center' : 'flex-start', px: compact ? 0 : .6, py: 1.25, mb: 2 }}>
      <Box sx={{ width: 34, height: 34, flex: '0 0 auto', bgcolor: 'primary.main', color: 'white', borderRadius: '10px 10px 10px 2px', display: 'grid', placeItems: 'center', mr: compact ? 0 : 1.1 }}><Workspaces fontSize="small" /></Box>
      {!compact && <><Typography fontSize={19} fontWeight={800} letterSpacing="-.04em" sx={{flex:1}}>SeatOps</Typography><Tooltip title="Admin profile"><Avatar sx={{width:30,height:30,bgcolor:'#2f2e2c',fontSize:12,fontWeight:750}}>FA</Avatar></Tooltip><Tooltip title="Settings"><IconButton size="small" aria-label="Settings" sx={{ml:.2,color:'#77736e'}}><Settings fontSize="small"/></IconButton></Tooltip><Tooltip title="Sign out"><IconButton size="small" aria-label="Sign out" onClick={auth.logout} sx={{ml:.1,color:'#77736e'}}><Logout fontSize="small"/></IconButton></Tooltip></>}
    </Box>
    <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', pr: .5 }}>
      {!compact && <FormControl fullWidth size="small" sx={{ mb: 3 }}><InputLabel>Active location</InputLabel><Select value={globalLocation.selectedId} label="Active location" disabled={globalLocation.loading || !globalLocation.locations.length} onChange={event => globalLocation.setSelectedId(event.target.value)}><MenuItem value="all"><Typography variant="body2" fontWeight={700}>All locations</Typography></MenuItem>{globalLocation.locations.map(item => <MenuItem key={item.id} value={item.id}><Box><Typography variant="body2" fontWeight={650}>{item.name}</Typography><Typography variant="caption" color="text.secondary">{item.organizationName}</Typography></Box></MenuItem>)}</Select></FormControl>}
      {groups.map(group => <Box key={group.label} sx={{ mb: compact ? 1.2 : 2.5 }}>{!compact && <Typography variant="overline" sx={{ display: 'block', px: 1.4, mb: .7, color: '#99948e', fontWeight: 750, letterSpacing: '.09em' }}>{group.label}</Typography>}<List disablePadding sx={{ display: 'grid', gap: .35 }}>{group.items.map(item => { const selected = location.pathname === item.to; const link = <ListItemButton key={`${group.label}-${item.label}`} component={RouterLink} to={item.to} onClick={() => setMobileOpen(false)} selected={selected} sx={{ borderRadius: 2.2, minHeight: 43, px: compact ? 1.2 : 1.5, justifyContent: compact ? 'center' : 'flex-start', color: selected ? '#d9520a' : '#62615d', '&.Mui-selected': { bgcolor: '#fff0e7' }, '&.Mui-selected:hover': { bgcolor: '#ffe7d8' } }}><ListItemIcon sx={{ minWidth: compact ? 0 : 38, justifyContent: 'center', color: 'inherit' }}>{item.icon}</ListItemIcon>{!compact && <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 12.5, fontWeight: selected ? 720 : 650 }} />}</ListItemButton>; return compact ? <Tooltip key={`${group.label}-${item.label}`} title={item.label} placement="right">{link}</Tooltip> : link; })}</List></Box>)}
    </Box>
    {compact ? <Tooltip title="Expand navigation" placement="right"><IconButton aria-label="Expand navigation" onClick={() => setCollapsed(false)} sx={{ mx: 'auto', color: 'text.secondary' }}><ChevronRight /></IconButton></Tooltip>
      : <Button variant="text" startIcon={<ChevronLeft />} onClick={() => setCollapsed(true)} sx={{ justifyContent: 'flex-start' }}>Collapse navigation</Button>}
  </Box>;
  return <Box sx={{
    minHeight: '100vh',
    '& .MuiTypography-h4': { fontSize: { xs: 23, sm: 27 }, lineHeight: 1.2, fontWeight: 720, letterSpacing: '-.035em' },
    '& .MuiTypography-h5': { fontSize: 18, lineHeight: 1.3, fontWeight: 750, letterSpacing: '-.02em' },
    '& .MuiTypography-h6': { fontSize: 15, lineHeight: 1.35, fontWeight: 720, letterSpacing: '-.015em' },
    '& .MuiTypography-body1': { fontSize: 13, lineHeight: 1.5 },
    '& .MuiTypography-body2': { fontSize: 12, lineHeight: 1.5 },
    '& .MuiTypography-caption': { fontSize: 10.5, lineHeight: 1.4 },
    '& .MuiTypography-overline': { fontSize: 9.5, lineHeight: 1.5, letterSpacing: '.12em', fontWeight: 750 },
    '& .MuiInputLabel-root': { fontSize: 11.5 },
    '& .MuiSelect-select, & .MuiInputBase-input': { fontSize: 12, lineHeight: 1.4 },
    '& .MuiButton-root': { minHeight: 32, px: 1.4, borderRadius: '8px', fontSize: 10.5, fontWeight: 700 },
    '& .MuiButton-sizeSmall, & .MuiButton-sizeLarge': { minHeight: 32, px: 1.4, borderRadius: '8px', fontSize: 10.5 },
    '& .MuiChip-label': { fontSize: 10, lineHeight: 1.2, fontWeight: 650 },
    '& .MuiTableCell-root': { fontSize: 12, lineHeight: 1.5 },
    '& .MuiListItemText-primary': { fontSize: 12.5, lineHeight: 1.35 },
  }}>
    <AppBar position="fixed" color="inherit" elevation={0} sx={{ display: { md: 'none' }, borderBottom: '1px solid', borderColor: 'divider' }}><Toolbar><IconButton onClick={() => setMobileOpen(true)}><Menu /></IconButton><Typography fontWeight={800} sx={{ ml: 1 }}>SeatOps</Typography></Toolbar></AppBar>
    <Box component="nav"><Drawer variant="temporary" open={mobileOpen} onClose={() => setMobileOpen(false)} ModalProps={{ keepMounted: true }} sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: expandedDrawerWidth } }}>{navigation(false)}</Drawer><Drawer variant="permanent" sx={{ display: { xs: 'none', md: 'block' }, '& .MuiDrawer-paper': { width: collapsed ? collapsedDrawerWidth : expandedDrawerWidth, borderColor: '#eceae6', transition: theme => theme.transitions.create('width', { duration: theme.transitions.duration.shorter }) } }}>{navigation(collapsed)}</Drawer></Box>
    <Box component="main" sx={{ ml: { md: `${collapsed ? collapsedDrawerWidth : expandedDrawerWidth}px` }, transition: theme => theme.transitions.create('margin-left', { duration: theme.transitions.duration.shorter }), pt: { xs: '64px', md: 0 }, minHeight: '100vh' }}><Box sx={{ px: { xs: 2, sm: 3, lg: 5 }, py: { xs: 3, lg: 4 }, maxWidth: 1500 }}>{children}</Box></Box>
  </Box>;
}
