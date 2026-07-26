import { ChairAlt, ZoomIn, ZoomOut } from '@mui/icons-material';
import { Box, Button, Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { useState } from 'react';
import type { BookingSeat } from '../api/bookingApi';

const crestMap = '/floor-plans/crest-4th-floor.jpg';
const ascendasChennaiMap = '/floor-plans/ascendas-chennai-4th-floor.png';

export function floorMapFor(facility: string, floor: string, configured?: string) {
  if (configured) return configured;
  if (facility.toLowerCase().includes('ascendas') && /(^|\D)4(th)?(\D|$)/i.test(floor)) return ascendasChennaiMap;
  return facility.toLowerCase().includes('crest') && /(^|\D)4(th)?(\D|$)/i.test(floor) ? crestMap : undefined;
}

export function FloorPlan({ seats, selectedId, onSelect, facility, floor }: {
  seats: BookingSeat[]; selectedId: string; onSelect: (id: string) => void; facility: string; floor: string;
}) {
  const [zoom, setZoom] = useState(1);
  const image = floorMapFor(facility, floor, seats.find(seat => seat.mapAssetUri)?.mapAssetUri);
  const positioned = seats.filter(seat => seat.x != null && seat.y != null);
  const unpositioned = seats.filter(seat => seat.x == null || seat.y == null);

  if (!image) return <Box sx={{ border: '1px dashed', borderColor: 'divider', borderRadius: 3, p: 4, textAlign: 'center' }}>
    <Typography fontWeight={700}>No floor plan configured</Typography>
    <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Use Cards to choose a seat, or ask an administrator to add a map for this floor.</Typography>
  </Box>;

  return <Box>
    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
      <Stack direction="row" gap={1}><Chip size="small" color="success" label="Available" /><Chip size="small" label="Unavailable" /><Chip size="small" color="primary" label="Selected" /></Stack>
      <Stack direction="row"><Tooltip title="Zoom out"><span><IconButton size="small" disabled={zoom <= .75} onClick={() => setZoom(value => Math.max(.75, value - .25))}><ZoomOut /></IconButton></span></Tooltip><Tooltip title="Zoom in"><span><IconButton size="small" disabled={zoom >= 2} onClick={() => setZoom(value => Math.min(2, value + .25))}><ZoomIn /></IconButton></span></Tooltip></Stack>
    </Stack>
    <Box sx={{ overflow: 'auto', maxHeight: '72vh', border: '1px solid', borderColor: 'divider', borderRadius: 3, bgcolor: '#ecebe5' }}>
      <Box sx={{ position: 'relative', width: `${zoom * 100}%`, minWidth: 520, lineHeight: 0, mx: 'auto' }}>
        <Box component="img" src={image} alt={`${facility} ${floor} floor plan`} sx={{ width: '100%', height: 'auto', display: 'block' }} />
        {positioned.map(seat => {
          const selected = seat.id === selectedId;
          return <Tooltip key={seat.id} title={`${seat.seatCode} · ${selected ? 'Selected' : seat.availabilityStatus}`}>
            <Button aria-label={`${seat.seatCode}, ${seat.availabilityStatus}`} onClick={() => seat.selectable && onSelect(seat.id)}
              sx={{ position: 'absolute', left: `${seat.x}%`, top: `${seat.y}%`, transform: 'translate(-50%,-50%)', minWidth: 0, width: { xs: 27, sm: 34 }, height: { xs: 27, sm: 34 }, p: 0, borderRadius: '50%', border: '2px solid #fff', boxShadow: 2, bgcolor: selected ? 'primary.main' : seat.availabilityStatus === 'AVAILABLE' ? 'success.main' : seat.availabilityStatus === 'HELD' ? 'warning.main' : 'grey.500', color: '#fff', opacity: seat.selectable || selected ? 1 : .72, '&:hover': { bgcolor: selected ? 'primary.dark' : seat.availabilityStatus === 'AVAILABLE' ? 'success.dark' : 'grey.600' } }}>
              <ChairAlt sx={{ fontSize: { xs: 16, sm: 20 } }} />
            </Button>
          </Tooltip>;
        })}
      </Box>
    </Box>
    {!!unpositioned.length && <Box sx={{ mt: 1.5, p: 1.5, borderRadius: 2, bgcolor: 'background.paper' }}><Typography variant="caption" color="text.secondary">{unpositioned.length} seat{unpositioned.length === 1 ? '' : 's'} not mapped yet</Typography><Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1 }}>{unpositioned.map(seat => <Button key={seat.id} size="small" variant={selectedId === seat.id ? 'contained' : 'outlined'} disabled={!seat.selectable} onClick={() => onSelect(seat.id)}>{seat.seatCode}</Button>)}</Stack></Box>}
  </Box>;
}
