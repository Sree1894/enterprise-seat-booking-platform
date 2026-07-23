import { ReactNode, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Apartment, ChairAlt, Dashboard, Domain, Hub, Logout, Menu, Settings, SyncAlt, Workspaces } from '@mui/icons-material';
import { AppBar, Avatar, Box, Drawer, FormControl, IconButton, InputLabel, List, ListItemButton, ListItemIcon, ListItemText, MenuItem, Select, Toolbar, Tooltip, Typography } from '@mui/material';
import { useGlobalLocation } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';

const drawerWidth = 294;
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
    { to: '/operations', label: 'HR sync & audit', icon: <SyncAlt /> },
  ] },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false); const location = useLocation();
  const globalLocation = useGlobalLocation();
  const auth = useAuth();
  const navigation = <Box sx={{ height: '100%', bgcolor: '#fff', p: 2.25, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
    <Box sx={{ display: 'flex', alignItems: 'center', px: 1, py: 1.25, mb: 2 }}><Box sx={{ width: 34, height: 34, bgcolor: 'primary.main', color: 'white', borderRadius: '10px 10px 10px 2px', display: 'grid', placeItems: 'center', mr: 1.2 }}><Workspaces fontSize="small" /></Box><Typography fontSize={21} fontWeight={800} letterSpacing="-.04em" sx={{flex:1}}>SeatOps</Typography><Tooltip title="Admin profile"><Avatar sx={{width:32,height:32,bgcolor:'#2f2e2c',fontSize:13,fontWeight:750}}>FA</Avatar></Tooltip><Tooltip title="Settings"><IconButton size="small" aria-label="Settings" sx={{ml:.4,color:'#77736e'}}><Settings fontSize="small"/></IconButton></Tooltip><Tooltip title="Sign out"><IconButton size="small" aria-label="Sign out" onClick={auth.logout} sx={{ml:.2,color:'#77736e'}}><Logout fontSize="small"/></IconButton></Tooltip></Box>
    <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', pr: .5 }}>
      <FormControl fullWidth size="small" sx={{ mb: 3 }}><InputLabel>Active location</InputLabel><Select value={globalLocation.selectedId} label="Active location" disabled={globalLocation.loading || !globalLocation.locations.length} onChange={event => globalLocation.setSelectedId(event.target.value)}><MenuItem value="all"><Typography variant="body2" fontWeight={700}>All locations</Typography></MenuItem>{globalLocation.locations.map(item => <MenuItem key={item.id} value={item.id}><Box><Typography variant="body2" fontWeight={650}>{item.name}</Typography><Typography variant="caption" color="text.secondary">{item.organizationName}</Typography></Box></MenuItem>)}</Select></FormControl>
      {groups.map(group => <Box key={group.label} sx={{ mb: 2.5 }}><Typography variant="overline" sx={{ display: 'block', px: 1.4, mb: .7, color: '#99948e', fontWeight: 750, letterSpacing: '.09em' }}>{group.label}</Typography><List disablePadding sx={{ display: 'grid', gap: .35 }}>{group.items.map(item => { const selected = location.pathname === item.to; return <ListItemButton key={`${group.label}-${item.label}`} component={RouterLink} to={item.to} onClick={() => setMobileOpen(false)} selected={selected} sx={{ borderRadius: 2.2, minHeight: 43, color: selected ? '#d9520a' : '#62615d', '&.Mui-selected': { bgcolor: '#fff0e7' }, '&.Mui-selected:hover': { bgcolor: '#ffe7d8' } }}><ListItemIcon sx={{ minWidth: 38, color: 'inherit' }}>{item.icon}</ListItemIcon><ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 15, fontWeight: selected ? 720 : 540 }} /></ListItemButton>; })}</List></Box>)}
    </Box>
  </Box>;
  return <Box sx={{ minHeight: '100vh' }}>
    <AppBar position="fixed" color="inherit" elevation={0} sx={{ display: { md: 'none' }, borderBottom: '1px solid', borderColor: 'divider' }}><Toolbar><IconButton onClick={() => setMobileOpen(true)}><Menu /></IconButton><Typography fontWeight={800} sx={{ ml: 1 }}>SeatOps</Typography></Toolbar></AppBar>
    <Box component="nav"><Drawer variant="temporary" open={mobileOpen} onClose={() => setMobileOpen(false)} ModalProps={{ keepMounted: true }} sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: drawerWidth } }}>{navigation}</Drawer><Drawer variant="permanent" sx={{ display: { xs: 'none', md: 'block' }, '& .MuiDrawer-paper': { width: drawerWidth, borderColor: '#eceae6' } }}>{navigation}</Drawer></Box>
    <Box component="main" sx={{ ml: { md: `${drawerWidth}px` }, pt: { xs: '64px', md: 0 }, minHeight: '100vh' }}><Box sx={{ px: { xs: 2, sm: 3, lg: 5 }, py: { xs: 3, lg: 4 }, maxWidth: 1500 }}>{children}</Box></Box>
  </Box>;
}
