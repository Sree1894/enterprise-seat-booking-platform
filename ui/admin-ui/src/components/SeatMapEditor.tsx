import { ChairAlt, Close, Save } from '@mui/icons-material';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, List, ListItemButton, ListItemText, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import type { SeatInventoryItem } from '../types/api';
import { floorMapFor } from './FloorPlan';

export function SeatMapEditor({ open, onClose, seats, facility, floor, onSave, saving }: {
  open: boolean; onClose: () => void; seats: SeatInventoryItem[]; facility: string; floor: string;
  onSave: (seat: SeatInventoryItem, x: number, y: number) => void; saving: boolean;
}) {
  const [selectedId, setSelectedId] = useState('');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<{ x: number; y: number } | null>(null);
  const selected = seats.find(seat => seat.id === selectedId);
  const image = floorMapFor(facility, floor, seats.find(seat => seat.mapAssetUri)?.mapAssetUri);
  const filtered = useMemo(() => seats.filter(seat => seat.seatCode.toLowerCase().includes(search.toLowerCase())), [seats, search]);

  const place = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!selected) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    setDraft({ x: Number((((event.clientX - bounds.left) / bounds.width) * 100).toFixed(4)), y: Number((((event.clientY - bounds.top) / bounds.height) * 100).toFixed(4)) });
  };
  return <Dialog open={open} onClose={onClose} fullWidth maxWidth="xl">
    <DialogTitle>Map seats · {facility} · {floor}<IconButton onClick={onClose} sx={{ position: 'absolute', right: 12, top: 10 }}><Close /></IconButton></DialogTitle>
    <DialogContent dividers sx={{ p: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '260px 1fr' }, minHeight: '72vh' }}>
      <Box sx={{ borderRight: { md: '1px solid' }, borderColor: 'divider', p: 2 }}>
        <Typography variant="body2" color="text.secondary">Choose a seat, then click its desk on the plan. Positions are saved as responsive percentages.</Typography>
        <TextField size="small" fullWidth placeholder="Find seat" value={search} onChange={event => setSearch(event.target.value)} sx={{ mt: 2 }} />
        <List dense sx={{ maxHeight: '58vh', overflow: 'auto' }}>{filtered.map(seat => <ListItemButton key={seat.id} selected={seat.id === selectedId} onClick={() => { setSelectedId(seat.id); setDraft(seat.x != null && seat.y != null ? { x: seat.x, y: seat.y } : null); }}><ListItemText primary={seat.seatCode} secondary={seat.x != null ? `Mapped · ${seat.x.toFixed(1)}%, ${seat.y?.toFixed(1)}%` : 'Not mapped'} /></ListItemButton>)}</List>
      </Box>
      <Box sx={{ p: 2, bgcolor: '#ecebe5', overflow: 'auto' }}>
        {!image ? <Alert severity="warning">No floor-plan image is configured for this floor.</Alert> : <Box onClick={place} sx={{ position: 'relative', width: '100%', maxWidth: 760, mx: 'auto', lineHeight: 0, cursor: selected ? 'crosshair' : 'default', boxShadow: 2 }}>
          <Box component="img" src={image} alt={`${facility} ${floor} floor plan`} sx={{ width: '100%', display: 'block' }} />
          {seats.filter(seat => seat.x != null && seat.y != null).map(seat => {
            const position = seat.id === selectedId && draft ? draft : { x: seat.x!, y: seat.y! };
            return <Tooltip key={seat.id} title={seat.seatCode}><Box sx={{ position: 'absolute', left: `${position.x}%`, top: `${position.y}%`, transform: 'translate(-50%,-50%)', width: 28, height: 28, borderRadius: '50%', bgcolor: seat.id === selectedId ? 'primary.main' : 'success.main', color: '#fff', border: '2px solid #fff', display: 'grid', placeItems: 'center', boxShadow: 2 }}><ChairAlt sx={{ fontSize: 17 }} /></Box></Tooltip>;
          })}
          {selected && selected.x == null && draft && <Box sx={{ position: 'absolute', left: `${draft.x}%`, top: `${draft.y}%`, transform: 'translate(-50%,-50%)', width: 28, height: 28, borderRadius: '50%', bgcolor: 'primary.main', color: '#fff', border: '2px solid #fff', display: 'grid', placeItems: 'center', boxShadow: 2 }}><ChairAlt sx={{ fontSize: 17 }} /></Box>}
        </Box>}
      </Box>
    </DialogContent>
    <DialogActions><Stack direction="row" alignItems="center" sx={{ width: '100%', px: 1 }}><Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>{selected ? `${selected.seatCode}${draft ? ` · ${draft.x.toFixed(2)}%, ${draft.y.toFixed(2)}%` : ' · click the map to place'}` : 'Select a seat to begin'}</Typography><Button onClick={onClose}>Close</Button><Button variant="contained" startIcon={<Save />} disabled={!selected || !draft || saving} onClick={() => selected && draft && onSave(selected, draft.x, draft.y)}>Save position</Button></Stack></DialogActions>
  </Dialog>;
}
