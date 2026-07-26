import { ChairAlt, ZoomIn, ZoomOut } from '@mui/icons-material';
import { Box, Button, Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import type { BookingSeat } from '../api/bookingApi';
import { floorMapFor } from './FloorPlan';

export function ZoneFloorPlan({ seats, selectedId, onSelect, facility, floor, zone }: {
  seats: BookingSeat[];
  selectedId: string;
  onSelect: (id: string) => void;
  facility: string;
  floor: string;
  zone: string;
}) {
  const [zoom, setZoom] = useState(1);
  const [imageRatio, setImageRatio] = useState(1);
  const image = floorMapFor(facility, floor, seats.find(seat => seat.mapAssetUri)?.mapAssetUri);
  const positioned = seats.filter(seat => seat.x != null && seat.y != null);
  const unpositioned = seats.filter(seat => seat.x == null || seat.y == null);
  const bounds = useMemo(() => {
    if (!positioned.length) return undefined;
    const xs = positioned.map(seat => Number(seat.x));
    const ys = positioned.map(seat => Number(seat.y));
    const padding = 7;
    const x = Math.max(0, Math.min(...xs) - padding);
    const y = Math.max(0, Math.min(...ys) - padding);
    const right = Math.min(100, Math.max(...xs) + padding);
    const bottom = Math.min(100, Math.max(...ys) + padding);
    return { x, y, width: Math.max(12, right - x), height: Math.max(12, bottom - y) };
  }, [positioned]);

  if (!image) return <Box sx={{ border: '1px dashed', borderColor: 'divider', borderRadius: 3, p: 4, textAlign: 'center' }}><Typography fontWeight={700}>No zone map available</Typography><Typography variant="body2" color="text.secondary">The floor plan must be configured before this zone can be displayed.</Typography></Box>;
  if (!bounds) return <Box sx={{ border: '1px dashed', borderColor: 'divider', borderRadius: 3, p: 4, textAlign: 'center' }}><Typography fontWeight={700}>No mapped seats in {zone}</Typography><Typography variant="body2" color="text.secondary">Ask the facility administrator to map this zone’s seats.</Typography></Box>;

  return <Box>
    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }} gap={1} sx={{ mb: 1 }}>
      <Stack direction="row" gap={1} alignItems="center"><Chip color="primary" label={zone} /><Typography variant="body2" color="text.secondary">{positioned.length} mapped seats</Typography></Stack>
      <Stack direction="row" alignItems="center" justifyContent="flex-end"><Tooltip title="Zoom out"><span><IconButton size="small" disabled={zoom <= .8} onClick={() => setZoom(value => Math.max(.8, value - .2))}><ZoomOut /></IconButton></span></Tooltip><Typography variant="caption" fontWeight={700}>{Math.round(zoom * 100)}%</Typography><Tooltip title="Zoom in"><span><IconButton size="small" disabled={zoom >= 1.8} onClick={() => setZoom(value => Math.min(1.8, value + .2))}><ZoomIn /></IconButton></span></Tooltip></Stack>
    </Stack>
    <Box sx={{ overflow: 'auto', maxHeight: '70vh', border: '1px solid', borderColor: 'divider', borderRadius: 3, bgcolor: '#e8edf2', p: { xs: 1, sm: 2 } }}>
      <Box sx={{ width: `${zoom * 100}%`, maxWidth: 1050 * zoom, minWidth: 420, mx: 'auto' }}>
        <Box sx={{ position: 'relative', width: '100%', aspectRatio: `${bounds.width * imageRatio} / ${bounds.height}`, overflow: 'hidden', bgcolor: '#fff', boxShadow: 3 }}>
          <Box component="img" src={image} alt={`${zone} zone plan`} onLoad={event => setImageRatio(event.currentTarget.naturalWidth / event.currentTarget.naturalHeight)}
            sx={{ position: 'absolute', width: `${10000 / bounds.width}%`, height: 'auto', maxWidth: 'none', left: `${-bounds.x / bounds.width * 100}%`, top: `${-bounds.y / bounds.height * 100}%`, display: 'block' }} />
          {positioned.map(seat => {
            const selected = seat.id === selectedId;
            const left = (Number(seat.x) - bounds.x) / bounds.width * 100;
            const top = (Number(seat.y) - bounds.y) / bounds.height * 100;
            return <Tooltip key={seat.id} title={`${seat.seatCode} · ${selected ? 'Selected' : seat.availabilityStatus}`}>
              <Button aria-label={`${seat.seatCode}, ${seat.availabilityStatus}`} disabled={!seat.selectable} onClick={() => seat.selectable && onSelect(seat.id)}
                sx={{ position: 'absolute', left: `${left}%`, top: `${top}%`, transform: 'translate(-50%,-50%)', minWidth: 0, width: 38, height: 38, p: 0,
                  borderRadius: '50%', border: '3px solid #fff', boxShadow: selected ? '0 0 0 4px rgba(243,111,33,.3)' : 3,
                  bgcolor: selected ? 'primary.main' : seat.availabilityStatus === 'AVAILABLE' ? 'success.main' : seat.availabilityStatus === 'HELD' ? 'warning.main' : 'grey.500',
                  color: '#fff', '&:hover': { bgcolor: selected ? 'primary.dark' : seat.availabilityStatus === 'AVAILABLE' ? 'success.dark' : 'grey.600' } }}>
                <ChairAlt sx={{ fontSize: 21 }} />
              </Button>
            </Tooltip>;
          })}
        </Box>
      </Box>
    </Box>
    {!!unpositioned.length && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>{unpositioned.length} seat{unpositioned.length === 1 ? '' : 's'} in this zone are not mapped yet.</Typography>}
  </Box>;
}
