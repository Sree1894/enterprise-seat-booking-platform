import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material';

export function LoadingState({ label = 'Loading workspace data…' }: { label?: string }) {
  return <Box sx={{ py: 8, display: 'grid', placeItems: 'center', gap: 2 }}><CircularProgress size={28} /><Typography color="text.secondary">{label}</Typography></Box>;
}

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return <Alert severity="error" action={retry && <Button color="inherit" size="small" onClick={retry}>Retry</Button>}>{message}</Alert>;
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return <Box sx={{ py: 8, px: 2, textAlign: 'center' }}><Typography variant="h6">{title}</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>{description}</Typography></Box>;
}

export function StatusChip({ status }: { status: string }) {
  const active = status === 'ACTIVE';
  return <Box component="span" sx={{ display: 'inline-flex', px: 1.2, py: .35, borderRadius: 5, fontSize: 12, fontWeight: 700, bgcolor: active ? '#e1f4eb' : '#f1f2f2', color: active ? '#17653c' : '#69716e' }}>{status}</Box>;
}
