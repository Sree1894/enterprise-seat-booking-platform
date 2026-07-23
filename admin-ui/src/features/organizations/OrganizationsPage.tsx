import { Add, Apartment } from '@mui/icons-material';
import { Alert, Box, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { errorMessage } from '../../api/client';
import { EmptyState, ErrorState, LoadingState, StatusChip } from '../../components/StateViews';

export function OrganizationsPage() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', defaultTimezone: 'Asia/Kolkata' });
  const organizations = useQuery({ queryKey: ['organizations'], queryFn: adminApi.organizations });
  const create = useMutation({ mutationFn: adminApi.createOrganization, onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['organizations'] }); setOpen(false); setForm({ code: '', name: '', defaultTimezone: 'Asia/Kolkata' }); } });
  return <Stack spacing={3}>
    <Stack direction="row" justifyContent="space-between" alignItems="center"><Box><Typography variant="h4">Organizations</Typography><Typography color="text.secondary" sx={{ mt: .7 }}>Top-level tenants that own locations and seats.</Typography></Box><Button variant="contained" startIcon={<Add />} onClick={() => setOpen(true)}>Add organization</Button></Stack>
    {organizations.isLoading ? <LoadingState /> : organizations.isError ? <ErrorState message={errorMessage(organizations.error)} retry={() => organizations.refetch()} /> : !organizations.data?.content.length ? <Card><EmptyState title="No organizations" description="Create the first organization to begin configuring workplaces." /></Card> : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2,1fr)', xl: 'repeat(3,1fr)' }, gap: 2 }}>{organizations.data.content.map(org => <Card key={org.id}><CardContent><Stack direction="row" justifyContent="space-between"><Box sx={{ width: 42, height: 42, bgcolor: 'primary.light', color: 'primary.main', borderRadius: 2.5, display: 'grid', placeItems: 'center' }}><Apartment /></Box><StatusChip status={org.status} /></Stack><Typography variant="h6" sx={{ mt: 2 }}>{org.name}</Typography><Typography variant="body2" color="text.secondary">{org.code} · {org.defaultTimezone}</Typography></CardContent></Card>)}</Box>}
    <Dialog open={open} onClose={() => !create.isPending && setOpen(false)} fullWidth maxWidth="sm"><form onSubmit={e => { e.preventDefault(); create.mutate(form); }}><DialogTitle>Add organization</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}>{create.isError && <Alert severity="error">{errorMessage(create.error)}</Alert>}<TextField required label="Organization code" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} inputProps={{ maxLength: 32 }} helperText="A short, unique identifier such as ACME" /><TextField required label="Organization name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /><TextField required label="Default timezone" value={form.defaultTimezone} onChange={e => setForm({ ...form, defaultTimezone: e.target.value })} /></Stack></DialogContent><DialogActions><Button onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" variant="contained" disabled={create.isPending}>{create.isPending ? 'Creating…' : 'Create'}</Button></DialogActions></form></Dialog>
  </Stack>;
}
