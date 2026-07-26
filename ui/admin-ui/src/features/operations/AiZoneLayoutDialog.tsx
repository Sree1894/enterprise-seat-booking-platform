import { AutoAwesome, CloudUpload, Publish, WarningAmber } from '@mui/icons-material';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, LinearProgress, Stack, TextField, Typography,
} from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { errorMessage } from '../../api/client';
import type { Resource } from '../../types/api';

type Geometry = {
  schemaVersion: number;
  id: string;
  name: string;
  pods: Array<{ id: string; position: number[]; size: number[]; orientation: string; rows: number; seatSides: string[]; confidence?: number }>;
  features: Array<{ id: string; type: string; label: string; position: number[]; size: number[]; confidence?: number }>;
  warnings?: string[];
  summary?: { pods: number; seatPositions: number; features: number };
};

const positionStyle = (item: { position: number[]; size: number[] }) => ({
  left: `${item.position[0] * 100}%`, top: `${item.position[1] * 100}%`,
  width: `${item.size[0] * 100}%`, height: `${item.size[1] * 100}%`,
});

export function AiZoneLayoutDialog({ open, zone, onClose }: { open: boolean; zone?: Resource; onClose: () => void }) {
  const qc = useQueryClient();
  const [image, setImage] = useState<File>();
  const [previewUrl, setPreviewUrl] = useState('');
  const [notes, setNotes] = useState('Use only the visibly highlighted zone. Count every desk position and identify single-sided pods.');
  const [geometryJson, setGeometryJson] = useState('');
  const geometry = useMemo(() => {
    try { return JSON.parse(geometryJson) as Geometry; } catch { return undefined; }
  }, [geometryJson]);
  const analyze = useMutation({
    mutationFn: () => {
      if (!zone || !image) throw new Error('Select a highlighted floor-plan image');
      return adminApi.analyzeZoneLayout(zone.id, image, zone.name, notes);
    },
    onSuccess: result => setGeometryJson(JSON.stringify(JSON.parse(result.geometryJson), null, 2)),
  });
  const publish = useMutation({
    mutationFn: () => {
      if (!zone || !geometry) throw new Error('Generate or enter valid geometry first');
      return adminApi.saveZoneLayout(zone.id, { schemaVersion: geometry.schemaVersion || 1, coordinateSystem: 'NORMALIZED_1', geometryJson: JSON.stringify(geometry) });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['zone-layout', zone?.id] });
      onClose();
    },
  });
  const seatCount = geometry?.summary?.seatPositions ?? geometry?.pods.reduce((total, pod) => total + pod.rows * Math.max(pod.seatSides?.length ?? 2, 1), 0) ?? 0;

  return <Dialog open={open} onClose={analyze.isPending || publish.isPending ? undefined : onClose} maxWidth="lg" fullWidth>
    <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><AutoAwesome color="primary" />Generate plain zone map with AI</DialogTitle>
    <DialogContent dividers>
      <Stack spacing={2}>
        <Alert severity="info">Upload a floor-plan image with the required zone visibly highlighted. AI creates the plain geometry; the existing Seats mode is used afterward to map real database seats and their amenities.</Alert>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '320px minmax(0,1fr)' }, gap: 2 }}>
          <Stack spacing={1.5}>
            <Button component="label" variant="outlined" startIcon={<CloudUpload />} sx={{ minHeight: 48 }}>
              {image ? image.name : 'Upload highlighted plan'}
              <input hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={event => {
                const file = event.target.files?.[0]; setImage(file);
                if (previewUrl) URL.revokeObjectURL(previewUrl);
                setPreviewUrl(file ? URL.createObjectURL(file) : '');
              }} />
            </Button>
            <TextField label="Zone" value={zone?.name ?? ''} disabled size="small" />
            <TextField label="Instructions for AI" value={notes} onChange={event => setNotes(event.target.value)} multiline minRows={4} />
            <Button variant="contained" startIcon={<AutoAwesome />} disabled={!image || !zone || analyze.isPending} onClick={() => analyze.mutate()}>
              {analyze.isPending ? 'Analyzing floor plan…' : 'Generate AI draft'}
            </Button>
            {analyze.isPending && <LinearProgress />}
            {previewUrl && <Box component="img" src={previewUrl} alt="Highlighted floor-plan upload" sx={{ width: '100%', maxHeight: 230, objectFit: 'contain', border: '1px solid #e5e7eb', borderRadius: 2 }} />}
            {analyze.error && <Alert severity="error">{errorMessage(analyze.error)}</Alert>}
          </Stack>

          <Stack spacing={1.5}>
            <Stack direction="row" gap={1} flexWrap="wrap">
              <Chip label={`${geometry?.pods.length ?? 0} pods`} />
              <Chip color="success" label={`${seatCount} empty seat positions`} />
              <Chip label={`${geometry?.features.length ?? 0} fixed features`} />
              <Chip color={geometry ? 'success' : 'default'} variant="outlined" label={geometry ? 'Valid JSON draft' : 'Waiting for draft'} />
            </Stack>
            <Box sx={{ position: 'relative', height: 360, bgcolor: '#fafaf8', border: '2px solid #807c74', overflow: 'hidden',
              backgroundImage: 'linear-gradient(#eceae5 1px,transparent 1px),linear-gradient(90deg,#eceae5 1px,transparent 1px)', backgroundSize: '20px 20px' }}>
              {!geometry && <Box sx={{ height: '100%', display: 'grid', placeItems: 'center', color: 'text.secondary' }}><Typography>Generated plain map preview</Typography></Box>}
              {geometry?.features.map(feature => <Box key={feature.id} sx={{ position: 'absolute', ...positionStyle(feature), border: '1px solid #8b877f', bgcolor: feature.type === 'planter' ? '#dcebd6' : '#f0f1f2', display: 'grid', placeItems: 'center', fontSize: 9, fontWeight: 800, textAlign: 'center' }}>{feature.label}</Box>)}
              {geometry?.pods.map(pod => <Box key={pod.id} sx={{ position: 'absolute', ...positionStyle(pod), border: '1px dashed #f36f21', bgcolor: '#fff7ed80' }}>
                <Box sx={pod.orientation === 'horizontal'
                  ? { position: 'absolute', left: '3%', right: '3%', top: '30%', height: '40%', border: '2px solid #777', bgcolor: '#f4f2ee' }
                  : { position: 'absolute', top: '3%', bottom: '3%', left: '30%', width: '40%', border: '2px solid #777', bgcolor: '#f4f2ee' }} />
                {Array.from({ length: pod.rows * Math.max(pod.seatSides?.length ?? 2, 1) }).map((_, index) => <Box key={index} sx={{ position: 'absolute', width: 9, height: 9, borderRadius: '50%', bgcolor: '#22a060', border: '1px solid #137443',
                  left: pod.orientation === 'horizontal' ? `${12 + (index % pod.rows) * 76 / Math.max(pod.rows - 1, 1)}%` : index < pod.rows ? '14%' : '78%',
                  top: pod.orientation === 'horizontal' ? index < pod.rows ? '12%' : '72%' : `${10 + (index % pod.rows) * 80 / Math.max(pod.rows - 1, 1)}%` }} />)}
              </Box>)}
            </Box>
            {!!geometry?.warnings?.length && <Alert icon={<WarningAmber />} severity="warning">{geometry.warnings.join(' · ')}</Alert>}
            <Divider />
            <TextField label="AI geometry JSON" value={geometryJson} onChange={event => setGeometryJson(event.target.value)} multiline minRows={8} maxRows={14}
              error={!!geometryJson && !geometry} helperText={geometryJson && !geometry ? 'JSON is not valid.' : 'Advanced: review or correct the generated geometry before publishing.'} />
            {publish.error && <Alert severity="error">{errorMessage(publish.error)}</Alert>}
          </Stack>
        </Box>
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose}>Cancel</Button>
      <Button variant="contained" startIcon={<Publish />} disabled={!geometry || publish.isPending} onClick={() => publish.mutate()}>
        {publish.isPending ? 'Publishing…' : 'Publish geometry'}
      </Button>
    </DialogActions>
  </Dialog>;
}
