import { LockOutlined, Workspaces } from '@mui/icons-material';
import { Alert, Box, Button, Card, CardContent, FormControl, InputLabel, MenuItem, Select, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useAuth, type UserRole } from '../../context/AuthContext';

export function LoginPage() {
  const auth = useAuth(); const [role, setRole] = useState<UserRole>('ADMIN');
  const [email, setEmail] = useState('admin@gmail.com'); const [password, setPassword] = useState('1234'); const [invalid, setInvalid] = useState(false);
  const changeRole = (next: UserRole) => { setRole(next); setInvalid(false); setEmail(next === 'ADMIN' ? 'admin@gmail.com' : 'kumar@gmail.com'); setPassword(next === 'ADMIN' ? '1234' : '123456'); };
  return <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.1fr .9fr' }, bgcolor: '#fff' }}>
    <Box sx={{ display: { xs: 'none', md: 'flex' }, p: 7, bgcolor: '#191919', color: '#fff', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', overflow: 'hidden' }}>
      <Stack direction="row" alignItems="center" gap={1.3}><Box sx={{ width: 42, height: 42, bgcolor: 'primary.main', borderRadius: '13px 13px 13px 3px', display: 'grid', placeItems: 'center' }}><Workspaces /></Box><Typography variant="h5" fontWeight={800}>SeatOps</Typography></Stack>
      <Box sx={{ position: 'relative', zIndex: 1 }}><Typography variant="h2" fontWeight={760} letterSpacing="-.05em" maxWidth={620}>A better seat, right when you need it.</Typography><Typography color="#b8b5b0" fontSize={19} maxWidth={560} sx={{ mt: 2 }}>One workplace portal for project-aware booking and facility operations.</Typography></Box>
      <Typography color="#85827d" variant="body2">Enterprise workplace experience · POC access</Typography>
      <Box sx={{ position: 'absolute', width: 440, height: 440, borderRadius: '50%', bgcolor: 'rgba(243,111,33,.12)', right: -150, bottom: -170 }} />
    </Box>
    <Box sx={{ display: 'grid', placeItems: 'center', p: 3, bgcolor: '#fafaf8' }}><Card sx={{ width: '100%', maxWidth: 470 }}><CardContent sx={{ p: { xs: 3, sm: 5 } }}>
      <Box sx={{ width: 48, height: 48, bgcolor: '#fff0e7', color: 'primary.main', borderRadius: 3, display: 'grid', placeItems: 'center', mb: 3 }}><LockOutlined /></Box>
      <Typography variant="h4">Welcome back</Typography><Typography color="text.secondary" sx={{ mt: 1, mb: 4 }}>Sign in to continue to your workplace.</Typography>
      <form onSubmit={event => { event.preventDefault(); setInvalid(!auth.login(email, password, role)); }}><Stack spacing={2.2}>
        {invalid && <Alert severity="error">Email, password, and login type do not match.</Alert>}
        <FormControl fullWidth><InputLabel>Login type</InputLabel><Select label="Login type" value={role} onChange={event => changeRole(event.target.value as UserRole)}><MenuItem value="ADMIN">Admin</MenuItem><MenuItem value="EMPLOYEE">Employee</MenuItem></Select></FormControl>
        <TextField required type="email" label="Email" value={email} onChange={event => { setEmail(event.target.value); setInvalid(false); }} />
        <TextField required type="password" label="Password" value={password} onChange={event => { setPassword(event.target.value); setInvalid(false); }} />
        <Button size="large" type="submit" variant="contained" sx={{ py: 1.35 }}>Sign in</Button>
      </Stack></form>
      <Box sx={{ mt: 3, p: 2, bgcolor: '#f7f7f5', borderRadius: 2 }}><Typography variant="caption" color="text.secondary">POC credentials are prefilled when you change login type.</Typography></Box>
    </CardContent></Card></Box>
  </Box>;
}
