import {
  AutoAwesome, ChairAlt, CropFree, DeleteOutline, FitScreen, Layers, PanToolAlt, Redo, Save,
  Search, Undo, WarningAmber, ZoomIn, ZoomOut,
} from '@mui/icons-material';
import {
  Alert, Box, Button, Card, Checkbox, Chip, Divider, FormControl, FormControlLabel, IconButton, InputLabel,
  LinearProgress, MenuItem, Select, Stack, TextField, ToggleButton, ToggleButtonGroup,
  Tooltip, Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { errorMessage } from '../../api/client';
import { floorMapFor } from '../../components/FloorPlan';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews';
import { useGlobalLocation } from '../../context/LocationContext';
import type { Resource, SeatInventoryItem } from '../../types/api';
import { AiZoneLayoutDialog } from './AiZoneLayoutDialog';

type Boundary = { x: number; y: number; width: number; height: number };
type Point = { x: number; y: number };
type Mode = 'zones' | 'seats' | 'preview';
type CanvasAction = 'draw' | 'resize' | 'seat' | undefined;

const zoneColors: Record<string, string> = {
  ODC: '#f36f21', GENERAL: '#2563eb', QUIET: '#7c3aed', COLLABORATION: '#d97706',
  SECURE: '#dc2626', ACCESSIBLE: '#16a34a', OTHER: '#64748b',
};
const boundaryOf = (zone?: Resource): Boundary | undefined => zone?.attributes.mapX == null ? undefined : ({
  x: Number(zone.attributes.mapX), y: Number(zone.attributes.mapY),
  width: Number(zone.attributes.mapWidth), height: Number(zone.attributes.mapHeight),
});
const overlaps = (a: Boundary, b: Boundary) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
const clamp = (value: number) => Math.max(0, Math.min(100, value));
const amenityOptions = ['Dual monitor', 'Docking station', 'Standing desk', 'Accessible', 'Window seat'];
const seatAmenities = (seat?: SeatInventoryItem): string[] => {
  try { return JSON.parse(seat?.amenitiesJson ?? '[]') as string[]; } catch { return []; }
};

export function FloorMapDesignerPage() {
  const globalLocation = useGlobalLocation();
  const qc = useQueryClient();
  const [facilityId, setFacilityId] = useState('');
  const [blockId, setBlockId] = useState('');
  const [floorId, setFloorId] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [seatId, setSeatId] = useState('');
  const [mode, setMode] = useState<Mode>('zones');
  const [zoom, setZoom] = useState(1);
  const [start, setStart] = useState<Point>();
  const [draft, setDraft] = useState<Boundary>();
  const [seatDraft, setSeatDraft] = useState<Point>();
  const [action, setAction] = useState<CanvasAction>();
  const [search, setSearch] = useState('');
  const [aiOpen, setAiOpen] = useState(false);
  const seatDrag = useRef<{ seat: SeatInventoryItem; point: Point } | undefined>(undefined);

  const capacity = useQuery({ queryKey: ['capacity'], queryFn: () => adminApi.capacity() });
  const scoped = (capacity.data ?? []).filter(row => globalLocation.selectedId === 'all' || row.locationId === globalLocation.selectedId);
  const facilities = useMemo(() => Array.from(new Map(scoped.map(row => [row.facilityId, row.facilityName])).entries()), [scoped]);
  const blocks = useMemo(() => Array.from(new Map(scoped.filter(row => !facilityId || row.facilityId === facilityId).map(row => [row.blockId, row.blockName])).entries()), [scoped, facilityId]);
  const floors = useMemo(() => Array.from(new Map(scoped.filter(row => (!facilityId || row.facilityId === facilityId) && (!blockId || row.blockId === blockId)).map(row => [row.floorId, row.floorName])).entries()), [scoped, facilityId, blockId]);
  const floorResources = useQuery({ queryKey: ['designer-floors', blockId], queryFn: () => adminApi.floors(blockId), enabled: !!blockId });
  const zones = useQuery({ queryKey: ['designer-zones', floorId], queryFn: () => adminApi.zones(floorId), enabled: !!floorId });
  const inventory = useQuery({ queryKey: ['designer-seats', floorId], queryFn: () => adminApi.seatInventory({ floorId, page: 0, size: 500 }), enabled: !!floorId });

  const selectedFacility = facilities.find(([id]) => id === facilityId)?.[1] ?? '';
  const selectedBlock = blocks.find(([id]) => id === blockId)?.[1] ?? '';
  const selectedFloorName = floors.find(([id]) => id === floorId)?.[1] ?? '';
  const floorResource = floorResources.data?.find(item => item.id === floorId);
  const image = floorMapFor(selectedFacility, selectedFloorName, String(floorResource?.attributes.mapAssetUri ?? '') || undefined);
  const selectedZone = zones.data?.find(zone => zone.id === zoneId);
  const selectedBoundary = draft ?? boundaryOf(selectedZone);
  const allSeats = inventory.data?.content ?? [];
  const selectedSeat = allSeats.find(seat => seat.id === seatId);
  const zoneSeats = allSeats.filter(seat => (!zoneId || seat.zoneId === zoneId) && `${seat.seatCode} ${seat.seatNumber}`.toLowerCase().includes(search.toLowerCase()));
  const mappedFloorSeats = allSeats.filter(seat => seat.x != null && seat.y != null);
  const mappedZoneSeats = zoneSeats.filter(seat => seat.x != null && seat.y != null).length;
  const conflicting = selectedBoundary ? (zones.data ?? []).filter(zone => zone.id !== zoneId && boundaryOf(zone) && overlaps(selectedBoundary, boundaryOf(zone)!)) : [];

  const refreshSeats = () => qc.invalidateQueries({ queryKey: ['designer-seats', floorId] });
  const saveBoundary = useMutation({
    mutationFn: () => {
      if (!selectedZone || !selectedBoundary) throw new Error('Select a zone and draw its boundary');
      return adminApi.updateZoneMapBoundary(selectedZone, selectedBoundary);
    },
    onSuccess: () => { setDraft(undefined); qc.invalidateQueries({ queryKey: ['designer-zones', floorId] }); },
  });
  const saveSeat = useMutation({
    mutationFn: ({ seat, point }: { seat: SeatInventoryItem; point: Point }) => adminApi.updateSeatPosition(seat, point.x, point.y),
    onSuccess: () => { setSeatDraft(undefined); refreshSeats(); },
  });
  const unmapSeat = useMutation({
    mutationFn: (seat: SeatInventoryItem) => adminApi.unmapSeatPosition(seat),
    onSuccess: (_, seat) => { if (seat.id === seatId) setSeatId(''); setSeatDraft(undefined); refreshSeats(); },
  });
  const saveAmenities = useMutation({
    mutationFn: ({ seat, amenities }: { seat: SeatInventoryItem; amenities: string[] }) => adminApi.updateSeatAmenities(seat, amenities),
    onSuccess: () => refreshSeats(),
  });

  const resetSelection = () => { setZoneId(''); setSeatId(''); setDraft(undefined); setSeatDraft(undefined); setAction(undefined); };
  const point = (event: React.PointerEvent<HTMLDivElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: clamp((event.clientX - rect.left) / rect.width * 100), y: clamp((event.clientY - rect.top) / rect.height * 100) };
  };
  const beginCanvas = (event: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'zones' || !selectedZone || action) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const p = point(event);
    setStart(p); setAction('draw'); setDraft({ x: p.x, y: p.y, width: .1, height: .1 });
  };
  const moveCanvas = (event: React.PointerEvent<HTMLDivElement>) => {
    const p = point(event);
    if (action === 'draw' && start) setDraft({ x: Math.min(start.x, p.x), y: Math.min(start.y, p.y), width: Math.abs(p.x - start.x), height: Math.abs(p.y - start.y) });
    if (action === 'resize' && selectedBoundary) setDraft({ ...selectedBoundary, width: Math.max(.1, p.x - selectedBoundary.x), height: Math.max(.1, p.y - selectedBoundary.y) });
    if (action === 'seat' && seatDrag.current) {
      seatDrag.current.point = p;
      setSeatDraft(p);
    }
  };
  const finishCanvas = () => {
    if (action === 'seat' && seatDrag.current) saveSeat.mutate(seatDrag.current);
    seatDrag.current = undefined;
    setStart(undefined); setAction(undefined);
  };
  const placeSeat = (event: React.MouseEvent<HTMLDivElement>) => {
    if (mode !== 'seats' || !selectedSeat || action || seatDraft) return;
    const rect = event.currentTarget.getBoundingClientRect();
    saveSeat.mutate({ seat: selectedSeat, point: { x: clamp((event.clientX - rect.left) / rect.width * 100), y: clamp((event.clientY - rect.top) / rect.height * 100) } });
  };
  const selectMode = (value: Mode) => { setMode(value); setSeatDraft(undefined); setAction(undefined); };
  const updateBoundaryField = (key: keyof Boundary, value: number) => {
    if (!selectedBoundary) return;
    const next = { ...selectedBoundary, [key]: clamp(value) };
    if (key === 'width') next.width = Math.min(next.width, 100 - next.x);
    if (key === 'height') next.height = Math.min(next.height, 100 - next.y);
    setDraft(next);
  };

  if (capacity.isLoading) return <LoadingState label="Loading floor-map inventory…" />;
  if (capacity.isError) return <ErrorState message={errorMessage(capacity.error)} retry={() => capacity.refetch()} />;

  const mutationError = saveBoundary.error ?? saveSeat.error ?? unmapSeat.error;
  const statusLabel = saveBoundary.isPending || saveSeat.isPending || unmapSeat.isPending ? 'Saving…' : draft || seatDraft ? 'Unsaved changes' : 'All changes saved';

  return <Box sx={{ mx: { xs: -2, sm: -3, lg: -5 }, my: { xs: -3, lg: -4 }, bgcolor: '#f5f6f8', minHeight: '100vh' }}>
    <Box sx={{ px: { xs: 2, md: 3 }, py: 1.5, bgcolor: '#fff', borderBottom: '1px solid #e5e7eb', display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
      <Box sx={{ mr: 'auto' }}>
        <Typography fontWeight={800} fontSize={20}>Floor Map Designer</Typography>
        <Typography variant="caption" color="text.secondary">
          Operations / {selectedFacility || 'Facility'} / {selectedBlock || 'Block'} / {selectedFloorName || 'Floor'}
        </Typography>
      </Box>
      <Chip size="small" color={draft || seatDraft ? 'warning' : 'success'} variant="outlined" label={statusLabel} />
      <Tooltip title="Undo is available after history support"><span><IconButton disabled><Undo /></IconButton></span></Tooltip>
      <Tooltip title="Redo is available after history support"><span><IconButton disabled><Redo /></IconButton></span></Tooltip>
      <Button variant="outlined" startIcon={<AutoAwesome />} disabled={!selectedZone} onClick={() => setAiOpen(true)}>Generate zone with AI</Button>
      {mode === 'zones' && <Button variant="contained" startIcon={<Save />} disabled={!selectedBoundary || saveBoundary.isPending} onClick={() => saveBoundary.mutate()}>Save layout</Button>}
    </Box>

    <Box sx={{ p: 2, bgcolor: '#fff', borderBottom: '1px solid #e5e7eb' }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3,minmax(180px,280px))' }, gap: 1.5 }}>
        <FormControl size="small"><InputLabel>Facility</InputLabel><Select value={facilityId} label="Facility" onChange={event => { setFacilityId(event.target.value); setBlockId(''); setFloorId(''); resetSelection(); }}>{facilities.map(([id, name]) => <MenuItem key={id} value={id}>{name}</MenuItem>)}</Select></FormControl>
        <FormControl size="small"><InputLabel>Block</InputLabel><Select value={blockId} label="Block" onChange={event => { setBlockId(event.target.value); setFloorId(''); resetSelection(); }}>{blocks.map(([id, name]) => <MenuItem key={id} value={id}>{name}</MenuItem>)}</Select></FormControl>
        <FormControl size="small"><InputLabel>Floor</InputLabel><Select value={floorId} label="Floor" onChange={event => { setFloorId(event.target.value); resetSelection(); }}>{floors.map(([id, name]) => <MenuItem key={id} value={id}>{name}</MenuItem>)}</Select></FormControl>
      </Box>
    </Box>

    {!floorId ? <Box sx={{ p: 3 }}><Card><EmptyState title="Choose a floor" description="Select a facility, block and floor to open its visual workspace." /></Card></Box>
      : zones.isLoading || inventory.isLoading ? <Box sx={{ p: 3 }}><LoadingState label="Loading designer…" /></Box>
      : !image ? <Box sx={{ p: 3 }}><Alert severity="warning">This floor does not have a floor-plan image. Configure its map asset before drawing zones.</Alert></Box>
      : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '64px minmax(0,1fr) 280px', xl: '76px minmax(0,1fr) 320px' }, minHeight: 'calc(100vh - 150px)' }}>
        <Box sx={{ bgcolor: '#fff', borderRight: '1px solid #e5e7eb', p: 1, display: { xs: 'none', lg: 'flex' }, flexDirection: 'column', alignItems: 'center', gap: 1 }}>
          {([
            ['zones', <Layers />, 'Draw and edit zones'],
            ['seats', <ChairAlt />, 'Place and move seats'],
            ['preview', <PanToolAlt />, 'Preview published layout'],
          ] as const).map(([value, icon, label]) => <Tooltip key={value} title={label} placement="right"><IconButton color={mode === value ? 'primary' : 'default'} onClick={() => selectMode(value)} sx={{ bgcolor: mode === value ? '#fff0e7' : 'transparent', borderRadius: 2 }}>{icon}</IconButton></Tooltip>)}
          <Divider flexItem sx={{ my: .5 }} />
          <Tooltip title="Zoom in" placement="right"><span><IconButton disabled={zoom >= 1.8} onClick={() => setZoom(value => Math.min(1.8, value + .15))}><ZoomIn /></IconButton></span></Tooltip>
          <Typography variant="caption" fontWeight={700}>{Math.round(zoom * 100)}%</Typography>
          <Tooltip title="Zoom out" placement="right"><span><IconButton disabled={zoom <= .6} onClick={() => setZoom(value => Math.max(.6, value - .15))}><ZoomOut /></IconButton></span></Tooltip>
          <Tooltip title="Fit to screen" placement="right"><IconButton onClick={() => setZoom(1)}><FitScreen /></IconButton></Tooltip>
        </Box>

        <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ px: 2, py: 1, bgcolor: '#fff', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
            <ToggleButtonGroup exclusive size="small" value={mode} onChange={(_, value) => value && selectMode(value)}>
              <ToggleButton value="zones">Zones</ToggleButton><ToggleButton value="seats">Seats</ToggleButton><ToggleButton value="preview">Preview</ToggleButton>
            </ToggleButtonGroup>
            <Stack direction="row" spacing={1} alignItems="center">
              <Chip size="small" variant="outlined" label={`${zones.data?.length ?? 0} zones`} />
              <Chip size="small" variant="outlined" label={`${mappedFloorSeats.length}/${allSeats.length} seats mapped`} />
              <Chip size="small" icon={<CropFree />} label={mode === 'zones' ? 'Drag empty space to draw' : mode === 'seats' ? 'Drag a marker to move' : 'Read-only preview'} />
            </Stack>
          </Box>
          {mutationError && <Alert severity="error" sx={{ borderRadius: 0 }}>{errorMessage(mutationError)}</Alert>}
          <Box sx={{ flex: 1, minHeight: 560, p: { xs: 1, md: 3 }, bgcolor: '#e9edf2', overflow: 'auto',
            backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
            <Box
              onPointerDown={beginCanvas} onPointerMove={moveCanvas} onPointerUp={finishCanvas} onPointerCancel={finishCanvas} onClick={placeSeat}
              sx={{ position: 'relative', width: `${zoom * 100}%`, maxWidth: 1000 * zoom, minWidth: 520, mx: 'auto', lineHeight: 0,
                cursor: mode === 'zones' && selectedZone ? 'crosshair' : mode === 'seats' && selectedSeat ? 'crosshair' : 'default',
                userSelect: 'none', touchAction: 'none', bgcolor: '#fff', boxShadow: '0 12px 35px rgba(15,23,42,.18)' }}>
              <Box component="img" draggable={false} src={image} alt={`${selectedFloorName} floor plan`} sx={{ width: '100%', display: 'block', pointerEvents: 'none' }} />
              {(zones.data ?? []).map(zone => {
                const b = zone.id === zoneId && draft ? draft : boundaryOf(zone);
                if (!b) return null;
                const selected = zone.id === zoneId;
                const color = zoneColors[zone.type ?? 'OTHER'] ?? zoneColors.OTHER;
                return <Box key={zone.id} onPointerDown={event => {
                  if (mode !== 'zones') return;
                  event.stopPropagation(); setZoneId(zone.id); setSeatId(''); setDraft(undefined);
                }}
                  sx={{ position: 'absolute', left: `${b.x}%`, top: `${b.y}%`, width: `${b.width}%`, height: `${b.height}%`,
                    bgcolor: `${color}${selected ? '2f' : '18'}`, border: `${selected ? 3 : 2}px solid ${color}`, color,
                    lineHeight: 1.15, fontSize: 11, fontWeight: 800, p: .6, overflow: 'visible', zIndex: selected ? 2 : 1,
                    cursor: mode === 'zones' ? 'pointer' : 'default', boxShadow: selected ? `0 0 0 3px ${color}22` : 'none' }}>
                  <Box sx={{ display: 'inline-flex', bgcolor: '#fff', px: .6, py: .35, borderRadius: 1, boxShadow: 1, whiteSpace: 'nowrap' }}>{zone.name}</Box>
                  {selected && mode === 'zones' && <Box onPointerDown={event => { event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); setAction('resize'); setDraft(b); }}
                    sx={{ position: 'absolute', right: -7, bottom: -7, width: 14, height: 14, bgcolor: '#fff', border: `3px solid ${color}`, borderRadius: .5, cursor: 'nwse-resize' }} />}
                </Box>;
              })}
              {mappedFloorSeats.filter(seat => mode === 'preview' || !zoneId || seat.zoneId === zoneId).map(seat => {
                const isSelected = seat.id === seatId;
                const position = isSelected && seatDraft ? seatDraft : { x: Number(seat.x), y: Number(seat.y) };
                return <Tooltip key={seat.id} title={`${seat.seatCode} · ${seat.zoneName}`}>
                  <Box onPointerDown={event => {
                    if (mode !== 'seats') return;
                    event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId);
                    seatDrag.current = { seat, point: position };
                    setSeatId(seat.id); setZoneId(seat.zoneId ?? ''); setSeatDraft(position); setAction('seat');
                  }} sx={{ position: 'absolute', left: `${position.x}%`, top: `${position.y}%`, transform: 'translate(-50%,-50%)',
                    width: isSelected ? 30 : 24, height: isSelected ? 30 : 24, bgcolor: isSelected ? '#f36f21' : '#15803d',
                    color: '#fff', border: '2px solid #fff', borderRadius: '50%', display: 'grid', placeItems: 'center',
                    boxShadow: isSelected ? '0 0 0 4px rgba(243,111,33,.25)' : 2, zIndex: 4,
                    cursor: mode === 'seats' ? 'grab' : 'default', transition: action === 'seat' ? 'none' : 'width .15s,height .15s' }}>
                    <ChairAlt sx={{ fontSize: isSelected ? 18 : 14 }} />
                  </Box>
                </Tooltip>;
              })}
            </Box>
          </Box>
        </Box>

        <Box sx={{ bgcolor: '#fff', borderLeft: '1px solid #e5e7eb', p: 2, display: { xs: 'none', lg: 'block' }, overflowY: 'auto' }}>
          <Typography variant="overline" color="text.secondary" fontWeight={800}>Properties</Typography>
          <Typography variant="h6" sx={{ mt: .5 }}>{mode === 'zones' ? selectedZone?.name ?? 'Select a zone' : mode === 'seats' ? selectedSeat?.seatCode ?? 'Select a seat' : 'Floor overview'}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>
            {mode === 'zones' ? selectedZone ? `${selectedZone.type} zone` : 'Click a zone or choose one below.' : mode === 'seats' ? selectedSeat ? selectedSeat.zoneName : 'Click or drag a seat marker.' : `${selectedFloorName} layout coverage`}
          </Typography>
          <Divider sx={{ my: 2 }} />

          {mode !== 'preview' && <FormControl fullWidth size="small"><InputLabel>Zone</InputLabel><Select value={zoneId} label="Zone" onChange={event => { setZoneId(event.target.value); setSeatId(''); setDraft(undefined); }}>{(zones.data ?? []).map(zone => <MenuItem key={zone.id} value={zone.id}>{zone.name} · {zone.type}</MenuItem>)}</Select></FormControl>}

          {mode === 'zones' && selectedZone && <Stack spacing={1.4} sx={{ mt: 2 }}>
            <Box><Stack direction="row" justifyContent="space-between"><Typography variant="body2">Seat coverage</Typography><Typography variant="body2" fontWeight={700}>{mappedZoneSeats}/{zoneSeats.length}</Typography></Stack><LinearProgress variant="determinate" value={zoneSeats.length ? mappedZoneSeats / zoneSeats.length * 100 : 0} sx={{ mt: .8, height: 7, borderRadius: 4 }} /></Box>
            {selectedBoundary ? <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>{(['x', 'y', 'width', 'height'] as const).map(key => <TextField key={key} size="small" label={key.toUpperCase()} type="number" value={selectedBoundary[key].toFixed(2)} onChange={event => updateBoundaryField(key, Number(event.target.value))} inputProps={{ step: .25 }} />)}</Box> : <Alert severity="info">Drag across the plan to create this zone.</Alert>}
            {!!conflicting.length && <Alert icon={<WarningAmber />} severity="warning">Overlaps {conflicting.map(zone => zone.name).join(', ')}</Alert>}
            <Button variant="contained" startIcon={<Save />} disabled={!selectedBoundary || selectedBoundary.width < .1 || selectedBoundary.height < .1 || saveBoundary.isPending} onClick={() => saveBoundary.mutate()}>Save zone</Button>
          </Stack>}

          {mode === 'seats' && <Stack spacing={1.2} sx={{ mt: 2 }}>
            <TextField size="small" placeholder="Find a seat" value={search} onChange={event => setSearch(event.target.value)} InputProps={{ startAdornment: <Search fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} /> }} />
            <Typography variant="caption" color="text.secondary">Drag mapped markers to reposition them, or select an unmapped seat and click the plan.</Typography>
            <Stack spacing={.7} sx={{ maxHeight: 390, overflowY: 'auto', pr: .5 }}>
              {zoneSeats.map(seat => <Box key={seat.id} sx={{ display: 'flex', alignItems: 'center', gap: .5, p: .5, border: '1px solid', borderColor: seat.id === seatId ? 'primary.main' : '#e5e7eb', borderRadius: 2, bgcolor: seat.id === seatId ? '#fff7ed' : '#fff' }}>
                <Button fullWidth size="small" color="inherit" onClick={() => { setSeatId(seat.id); setSeatDraft(undefined); }} sx={{ justifyContent: 'space-between', minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={700} noWrap>{seat.seatCode}</Typography>
                  <Chip size="small" color={seat.x == null ? 'warning' : 'success'} variant="outlined" label={seat.x == null ? 'Unmapped' : 'Mapped'} />
                </Button>
                {seat.x != null && seat.y != null && <Tooltip title={`Unmap ${seat.seatCode}`}><span><IconButton color="error" size="small" disabled={unmapSeat.isPending} onClick={() => unmapSeat.mutate(seat)}><DeleteOutline fontSize="small" /></IconButton></span></Tooltip>}
              </Box>)}
            </Stack>
            {selectedSeat && <><Divider /><Typography variant="body2"><strong>Type:</strong> {selectedSeat.seatType}</Typography><Typography variant="body2"><strong>Status:</strong> {selectedSeat.status}</Typography>{selectedSeat.x != null && <Typography variant="body2"><strong>Position:</strong> {Number(selectedSeat.x).toFixed(2)}, {Number(selectedSeat.y).toFixed(2)}</Typography>}
              <Typography variant="overline" color="text.secondary" fontWeight={800}>Amenities</Typography>
              <Stack spacing={0}>{amenityOptions.map(amenity => {
                const active = seatAmenities(selectedSeat).includes(amenity);
                return <FormControlLabel key={amenity} control={<Checkbox size="small" checked={active} disabled={saveAmenities.isPending} onChange={() => {
                  const current = seatAmenities(selectedSeat);
                  saveAmenities.mutate({ seat: selectedSeat, amenities: active ? current.filter(value => value !== amenity) : [...current, amenity] });
                }} />} label={<Typography variant="body2">{amenity}</Typography>} />;
              })}</Stack>
            </>}
          </Stack>}

          {mode === 'preview' && <Stack spacing={1.2}>
            <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#f8fafc' }}><Typography variant="h4" fontWeight={800}>{mappedFloorSeats.length}</Typography><Typography variant="body2" color="text.secondary">of {allSeats.length} seats mapped</Typography></Box>
            <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#f8fafc' }}><Typography variant="h4" fontWeight={800}>{zones.data?.filter(zone => boundaryOf(zone)).length ?? 0}</Typography><Typography variant="body2" color="text.secondary">of {zones.data?.length ?? 0} zones mapped</Typography></Box>
          </Stack>}
        </Box>
      </Box>}
    <AiZoneLayoutDialog open={aiOpen} zone={selectedZone} onClose={() => setAiOpen(false)} />
  </Box>;
}
