import { Cancel, CloudSync, Download, ManageSearch, PlayArrow, Search, UploadFile } from '@mui/icons-material';
import { Alert, Box, Button, Card, CardContent, Chip, InputAdornment, Stack, TextField, Typography } from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { errorMessage } from '../../api/client';
import type { AdminJob } from '../../types/api';

type JobPath = 'hr-syncs' | 'seat-capacity/exports' | 'audit-exports' | 'seat-imports';
const operations: { path: JobPath; title: string; detail: string; action: string; icon: React.ReactNode; tone: string }[] = [
  { path: 'hr-syncs', title: 'Employee directory sync', detail: 'Refresh the resilient local employee projection from the configured HR source.', action: 'Start HR sync', icon: <CloudSync />, tone: '#3972a4' },
  { path: 'seat-imports', title: 'Seat inventory import', detail: 'Queue a bulk seat import for validation and asynchronous processing.', action: 'Queue import', icon: <UploadFile />, tone: '#7863a9' },
  { path: 'seat-capacity/exports', title: 'Capacity export', detail: 'Generate an export of seat totals by location, block, floor and zone.', action: 'Generate export', icon: <Download />, tone: '#0f766e' },
  { path: 'audit-exports', title: 'Audit export', detail: 'Generate an administrative activity export for governance review.', action: 'Generate audit', icon: <ManageSearch />, tone: '#bc6a2b' },
];

function JobResult({ job, onCancel, cancelling }: { job: AdminJob; onCancel: () => void; cancelling: boolean }) {
  const color = job.status === 'COMPLETED' ? 'success' : job.status === 'FAILED' ? 'error' : job.status === 'CANCELLED' ? 'default' : 'warning';
  return <Card><CardContent><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={2}><Box><Stack direction="row" gap={1} alignItems="center"><Typography variant="h6">Job details</Typography><Chip size="small" color={color} label={job.status} /></Stack><Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{job.type} · requested by {job.requestedBy}</Typography><Typography variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{job.jobId}</Typography>{job.result && <Alert severity="success" sx={{ mt: 2 }}>{job.result}</Alert>}{job.error && <Alert severity="error" sx={{ mt: 2 }}>{job.error}</Alert>}</Box>{job.status === 'QUEUED' && <Button color="error" variant="outlined" startIcon={<Cancel />} disabled={cancelling} onClick={onCancel}>Cancel job</Button>}</Stack></CardContent></Card>;
}

export function OperationsPage() {
  const [jobId, setJobId] = useState(''); const [job, setJob] = useState<AdminJob>();
  const submit = useMutation({ mutationFn: (path: JobPath) => adminApi.submitJob(path, { requestedFrom: 'admin-ui', requestedAt: new Date().toISOString() }), onSuccess: value => { setJob(value); setJobId(value.jobId); } });
  const lookup = useMutation({ mutationFn: adminApi.getJob, onSuccess: setJob });
  const cancel = useMutation({ mutationFn: adminApi.cancelJob, onSuccess: setJob });
  return <Stack spacing={3}><Box><Typography variant="h4">Admin operations</Typography><Typography color="text.secondary" sx={{ mt: .7 }}>Launch and monitor long-running work without holding an HTTP request open.</Typography></Box>
    {(submit.isError || lookup.isError || cancel.isError) && <Alert severity="error">{errorMessage(submit.error || lookup.error || cancel.error)}</Alert>}
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2,1fr)' }, gap: 2 }}>{operations.map(op => <Card key={op.path}><CardContent><Stack direction="row" gap={2}><Box sx={{ width: 46, height: 46, borderRadius: 2.5, bgcolor: `${op.tone}18`, color: op.tone, display: 'grid', placeItems: 'center', flex: '0 0 auto' }}>{op.icon}</Box><Box><Typography variant="h6">{op.title}</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .5, minHeight: 42 }}>{op.detail}</Typography><Button sx={{ mt: 2 }} startIcon={<PlayArrow />} variant="outlined" disabled={submit.isPending} onClick={() => submit.mutate(op.path)}>{op.action}</Button></Box></Stack></CardContent></Card>)}</Box>
    <Card><CardContent><Typography variant="h6">Job tracker</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .5, mb: 2 }}>Paste a job identifier returned by any asynchronous operation.</Typography><Stack direction={{ xs: 'column', sm: 'row' }} gap={1}><TextField fullWidth placeholder="019… job UUID" value={jobId} onChange={e => setJobId(e.target.value)} InputProps={{ startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }} /><Button variant="contained" disabled={!jobId || lookup.isPending} onClick={() => lookup.mutate(jobId)}>Check status</Button></Stack></CardContent></Card>
    {job && <JobResult job={job} cancelling={cancel.isPending} onCancel={() => cancel.mutate(job.jobId)} />}
  </Stack>;
}
