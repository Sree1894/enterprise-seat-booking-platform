import {
  CheckCircleOutline,
  Close,
  FilterAltOff,
  InfoOutlined,
  MapOutlined,
  MoreVert,
  Search,
  WarningAmberOutlined,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { errorMessage } from '../../api/client';
import { EmptyState, ErrorState, LoadingState, StatusChip } from '../../components/StateViews';
import { SeatMapEditor } from '../../components/SeatMapEditor';
import { useGlobalLocation } from '../../context/LocationContext';
import type { SeatInventoryItem } from '../../types/api';

const localDate = () => {
  const value = new Date();
  value.setMinutes(value.getMinutes() - value.getTimezoneOffset());
  return value.toISOString().slice(0, 10);
};

type SeatChange =
  | { seat: SeatInventoryItem; type: 'status'; action: 'activate' | 'deactivate' | 'retire' | 'restore' }
  | { seat: SeatInventoryItem; type: 'bookability'; bookable: boolean };
type BulkAction = 'bookable' | 'non-bookable' | 'activate' | 'deactivate' | 'retire' | 'restore';
type SortKey = 'seatCode' | 'locationName' | 'zoneName' | 'status';

const supportsBulkAction = (seat: SeatInventoryItem, operation: BulkAction) => {
  if (operation === 'bookable') return seat.status === 'ACTIVE' && !seat.bookable;
  if (operation === 'non-bookable') return seat.status === 'ACTIVE' && seat.bookable;
  if (operation === 'activate') return !['ACTIVE', 'RETIRED', 'UNAVAILABLE'].includes(seat.status);
  if (operation === 'deactivate') return seat.status === 'ACTIVE';
  if (operation === 'restore') return seat.status === 'RETIRED';
  return !['RETIRED', 'UNAVAILABLE'].includes(seat.status);
};

const initialFilters = (allocationDate = localDate()) => ({
  facilityId: 'all',
  blockId: 'all',
  floorId: 'all',
  zoneId: 'all',
  zoneType: 'all',
  status: 'all',
  bookable: 'all',
  allocationStatus: 'all',
  projectId: 'all',
  allocationDate,
});

export function SeatsPage() {
  const globalLocation = useGlobalLocation();
  const qc = useQueryClient();
  const [filters, setFilters] = useState(initialFilters);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [page, setPage] = useState(0);
  const [notice, setNotice] = useState('');
  const [mapOpen, setMapOpen] = useState(false);
  const [pendingChange, setPendingChange] = useState<SeatChange>();
  const [pendingBulk, setPendingBulk] = useState<BulkAction>();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [detailsSeat, setDetailsSeat] = useState<SeatInventoryItem>();
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement>();
  const [menuSeat, setMenuSeat] = useState<SeatInventoryItem>();
  const [sort, setSort] = useState<{ key: SortKey; direction: 'asc' | 'desc' }>({ key: 'seatCode', direction: 'asc' });

  const capacity = useQuery({ queryKey: ['capacity'], queryFn: () => adminApi.capacity() });
  const scopedCapacity = useMemo(
    () => (capacity.data ?? []).filter(row => globalLocation.selectedId === 'all' || !globalLocation.selectedId || row.locationId === globalLocation.selectedId),
    [capacity.data, globalLocation.selectedId],
  );
  const facilities = useMemo(() => Array.from(new Map(scopedCapacity.map(row => [row.facilityId, row.facilityName])).entries()), [scopedCapacity]);
  const blocks = useMemo(() => Array.from(new Map(scopedCapacity.filter(row => filters.facilityId === 'all' || row.facilityId === filters.facilityId).map(row => [row.blockId, row.blockName])).entries()), [scopedCapacity, filters.facilityId]);
  const floors = useMemo(() => Array.from(new Map(scopedCapacity.filter(row => (filters.facilityId === 'all' || row.facilityId === filters.facilityId) && (filters.blockId === 'all' || row.blockId === filters.blockId)).map(row => [row.floorId, row.floorName])).entries()), [scopedCapacity, filters.facilityId, filters.blockId]);
  const zones = useMemo(() => Array.from(new Map(scopedCapacity.filter(row => (filters.floorId === 'all' || row.floorId === filters.floorId) && (filters.blockId === 'all' || row.blockId === filters.blockId)).map(row => [row.zoneId, row.zoneName])).entries()), [scopedCapacity, filters.floorId, filters.blockId]);
  const organizationIds = useMemo(() => Array.from(new Set((globalLocation.selected ? [globalLocation.selected] : globalLocation.locations).map(location => location.organizationId))), [globalLocation.locations, globalLocation.selected]);
  const projectQueries = useQueries({ queries: organizationIds.map(organizationId => ({ queryKey: ['projects', organizationId], queryFn: () => adminApi.projects(organizationId), staleTime: 60_000 })) });
  const projects = useMemo(() => projectQueries.flatMap(query => query.data ?? []).sort((a, b) => a.name.localeCompare(b.name)), [projectQueries]);
  const params = {
    locationId: globalLocation.selectedId === 'all' ? undefined : globalLocation.selectedId || undefined,
    facilityId: filters.facilityId === 'all' ? undefined : filters.facilityId,
    blockId: filters.blockId === 'all' ? undefined : filters.blockId,
    floorId: filters.floorId === 'all' ? undefined : filters.floorId,
    zoneId: filters.zoneId === 'all' ? undefined : filters.zoneId,
    zoneType: filters.zoneType === 'all' ? undefined : filters.zoneType,
    status: filters.status === 'all' ? undefined : filters.status,
    bookable: filters.bookable === 'all' ? undefined : filters.bookable === 'true',
    allocationStatus: filters.allocationStatus === 'all' ? undefined : filters.allocationStatus,
    projectId: filters.projectId === 'all' ? undefined : filters.projectId,
    allocationDate: filters.allocationDate,
    q: deferredSearch || undefined,
    page,
    size: 100,
  };
  const inventory = useQuery({ queryKey: ['seat-inventory', params], queryFn: () => adminApi.seatInventory(params), placeholderData: previous => previous });
  const seats = useMemo(() => [...(inventory.data?.content ?? [])].sort((a, b) => {
    const result = String(a[sort.key] ?? '').localeCompare(String(b[sort.key] ?? ''), undefined, { numeric: true });
    return sort.direction === 'asc' ? result : -result;
  }), [inventory.data?.content, sort]);
  const selectedSeats = useMemo(() => seats.filter(seat => selectedIds.includes(seat.id)), [seats, selectedIds]);
  const bulkTargets = useMemo(() => pendingBulk ? selectedSeats.filter(seat => supportsBulkAction(seat, pendingBulk)) : [], [pendingBulk, selectedSeats]);
  const allSelected = seats.length > 0 && selectedSeats.length === seats.length;
  const activeFilterCount = Object.entries(filters).filter(([key, value]) => key !== 'allocationDate' && value !== 'all').length + (search ? 1 : 0);

  useEffect(() => {
    setFilters(previous => initialFilters(previous.allocationDate));
    setSelectedIds([]);
    setPage(0);
  }, [globalLocation.selectedId]);
  useEffect(() => setSelectedIds([]), [inventory.data]);

  const update = (key: keyof typeof filters, value: string) => {
    setFilters(previous => ({
      ...previous,
      [key]: value,
      ...(key === 'facilityId' ? { blockId: 'all', floorId: 'all', zoneId: 'all' } : {}),
      ...(key === 'blockId' ? { floorId: 'all', zoneId: 'all' } : {}),
      ...(key === 'floorId' ? { zoneId: 'all' } : {}),
    }));
    setPage(0);
  };
  const refreshInventory = () => {
    qc.invalidateQueries({ queryKey: ['seat-inventory'] });
    qc.invalidateQueries({ queryKey: ['capacity'] });
  };
  const action = useMutation({
    mutationFn: (change: SeatChange) => change.type === 'status'
      ? adminApi.changeSeatStatus(change.seat, change.action)
      : adminApi.changeSeatBookability(change.seat, change.bookable),
    onSuccess: (_, request) => {
      refreshInventory();
      setNotice(`Seat ${request.seat.seatCode} updated.`);
      setPendingChange(undefined);
      setMenuSeat(undefined);
    },
  });
  const bulk = useMutation({
    mutationFn: async ({ seats: targetSeats, operation }: { seats: SeatInventoryItem[]; operation: BulkAction }) => {
      await Promise.all(targetSeats.map(seat => operation === 'bookable' || operation === 'non-bookable'
        ? adminApi.changeSeatBookability(seat, operation === 'bookable')
        : adminApi.changeSeatStatus(seat, operation)));
    },
    onSuccess: (_, request) => {
      refreshInventory();
      setNotice(`${request.seats.length} seats updated.`);
      setSelectedIds([]);
      setPendingBulk(undefined);
    },
  });
  const position = useMutation({
    mutationFn: ({ seat, x, y }: { seat: SeatInventoryItem; x: number; y: number }) => adminApi.updateSeatPosition(seat, x, y),
    onSuccess: (_, request) => {
      qc.invalidateQueries({ queryKey: ['seat-inventory'] });
      setNotice(`${request.seat.seatCode} position saved.`);
    },
  });

  const changeLabel = pendingChange?.type === 'bookability' ? pendingChange.bookable ? 'Make bookable' : 'Make non-bookable'
    : pendingChange?.action === 'restore' ? 'Restore seat'
      : pendingChange?.action === 'retire' ? 'Retire seat'
        : pendingChange?.action === 'deactivate' ? 'Deactivate seat' : 'Activate seat';
  const changeDescription = pendingChange?.type === 'bookability'
    ? pendingChange.bookable
      ? 'This active seat will become available for project allocation and employee booking.'
      : 'This seat will remain active in inventory but will be excluded from new allocations and bookings.'
    : pendingChange?.action === 'retire'
      ? 'Retirement removes this seat from operational use. Historical bookings and allocations are retained. You can restore the seat later.'
      : pendingChange?.action === 'restore'
        ? 'The retired seat will return to ACTIVE and become bookable again.'
        : pendingChange?.action === 'deactivate'
          ? 'The seat will remain in inventory but cannot be booked until it is activated again.'
          : 'The seat will return to active, bookable inventory.';
  const bulkLabel = pendingBulk === 'bookable' ? 'Make bookable' : pendingBulk === 'non-bookable' ? 'Make non-bookable'
    : pendingBulk ? `${pendingBulk[0].toUpperCase()}${pendingBulk.slice(1)}` : '';
  const selectedFacility = facilities.find(([id]) => id === filters.facilityId)?.[1] ?? '';
  const selectedFloor = floors.find(([id]) => id === filters.floorId)?.[1] ?? '';

  const openActions = (event: React.MouseEvent<HTMLElement>, seat: SeatInventoryItem) => {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
    setMenuSeat(seat);
  };
  const closeActions = () => setMenuAnchor(undefined);
  const chooseChange = (change: SeatChange) => {
    closeActions();
    setPendingChange(change);
  };
  const sortBy = (key: SortKey) => setSort(previous => ({ key, direction: previous.key === key && previous.direction === 'asc' ? 'desc' : 'asc' }));

  return <Stack spacing={3}>
    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'end' }} gap={2}>
      <Box>
        <Typography variant="body2" color="text.secondary">{globalLocation.selected ? `${globalLocation.selected.organizationName} / ${globalLocation.selected.name}` : 'All organizations / All locations'}</Typography>
        <Typography variant="h4" sx={{ mt: .6 }}>Seat inventory</Typography>
        <Typography color="text.secondary" sx={{ mt: .7 }}>Manage seat availability, lifecycle, allocation and map readiness.</Typography>
      </Box>
      <Button variant="outlined" startIcon={<MapOutlined />} disabled={filters.facilityId === 'all' || filters.floorId === 'all' || !seats.length} onClick={() => setMapOpen(true)}>Map seat positions</Button>
    </Stack>
    {capacity.isError && <ErrorState message={errorMessage(capacity.error)} retry={() => capacity.refetch()} />}
    <Card>
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
          <Typography variant="subtitle2">Filters {activeFilterCount > 0 && <Chip size="small" label={activeFilterCount} color="primary" sx={{ ml: .7 }} />}</Typography>
          <Button size="small" startIcon={<FilterAltOff />} disabled={!activeFilterCount} onClick={() => { setFilters(initialFilters(filters.allocationDate)); setSearch(''); setPage(0); }}>Clear filters</Button>
        </Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3,1fr)', xl: 'repeat(4,1fr)' }, gap: 1.5 }}>
          <TextField placeholder="Search seat code or number" value={search} onChange={event => { setSearch(event.target.value); setPage(0); }} InputProps={{ startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }} />
          <Filter label="Facility" value={filters.facilityId} onChange={value => update('facilityId', value)} options={facilities} />
          <Filter label="Block" value={filters.blockId} onChange={value => update('blockId', value)} options={blocks} />
          <Filter label="Floor" value={filters.floorId} onChange={value => update('floorId', value)} options={floors} />
          <Filter label="Zone" value={filters.zoneId} onChange={value => update('zoneId', value)} options={zones} />
          <Filter label="Zone type" value={filters.zoneType} onChange={value => update('zoneType', value)} options={['GENERAL', 'QUIET', 'COLLABORATION', 'SECURE', 'ACCESSIBLE', 'ODC', 'OTHER'].map(value => [value, value])} />
          <Filter label="Status" value={filters.status} onChange={value => update('status', value)} options={['ACTIVE', 'INACTIVE', 'MAINTENANCE', 'RETIRED', 'UNAVAILABLE'].map(value => [value, value])} />
          <Filter label="Availability" value={filters.bookable} onChange={value => update('bookable', value)} options={[['true', 'Bookable'], ['false', 'Not bookable']]} />
          <Filter label="Allocation" value={filters.allocationStatus} onChange={value => update('allocationStatus', value)} options={[['ALLOCATED', 'Allocated'], ['UNALLOCATED', 'Unallocated']]} />
          <Filter label="Project" value={filters.projectId} onChange={value => update('projectId', value)} options={projects.map(project => [project.id, `${project.code} · ${project.name}`])} />
          <TextField type="date" label="Allocation date" InputLabelProps={{ shrink: true }} value={filters.allocationDate} onChange={event => update('allocationDate', event.target.value)} />
        </Box>
      </CardContent>
    </Card>
    {selectedSeats.length > 0 && <Card variant="outlined" sx={{ borderColor: 'primary.main', bgcolor: 'primary.50' }}>
      <CardContent sx={{ py: '12px !important' }}>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} gap={1}>
          <Typography fontWeight={700}>{selectedSeats.length} seat{selectedSeats.length === 1 ? '' : 's'} selected</Typography>
          <Stack direction="row" gap={1} flexWrap="wrap">
            <Button size="small" disabled={!selectedSeats.some(seat => supportsBulkAction(seat, 'bookable'))} onClick={() => setPendingBulk('bookable')}>Make bookable</Button>
            <Button size="small" disabled={!selectedSeats.some(seat => supportsBulkAction(seat, 'non-bookable'))} onClick={() => setPendingBulk('non-bookable')}>Make non-bookable</Button>
            <Button size="small" disabled={!selectedSeats.some(seat => supportsBulkAction(seat, 'activate'))} onClick={() => setPendingBulk('activate')}>Activate</Button>
            <Button size="small" disabled={!selectedSeats.some(seat => supportsBulkAction(seat, 'deactivate'))} onClick={() => setPendingBulk('deactivate')}>Deactivate</Button>
            <Button size="small" disabled={!selectedSeats.some(seat => supportsBulkAction(seat, 'restore'))} onClick={() => setPendingBulk('restore')}>Restore</Button>
            <Button size="small" color="error" disabled={!selectedSeats.some(seat => supportsBulkAction(seat, 'retire'))} onClick={() => setPendingBulk('retire')}>Retire</Button>
            <Button size="small" onClick={() => setSelectedIds([])}>Clear selection</Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>}
    {inventory.isLoading ? <LoadingState label="Loading seat inventory…" /> : inventory.isError ? <ErrorState message={errorMessage(inventory.error)} retry={() => inventory.refetch()} /> : !seats.length ? <Card><EmptyState title="No seats match these filters" description="Clear one or more filters or generate seats for a zone." /></Card> : <Card>
      <TableContainer>
        <Table>
          <TableHead><TableRow>
            <TableCell padding="checkbox"><Checkbox checked={allSelected} indeterminate={selectedSeats.length > 0 && !allSelected} onChange={event => setSelectedIds(event.target.checked ? seats.map(seat => seat.id) : [])} inputProps={{ 'aria-label': 'Select all seats on this page' }} /></TableCell>
            <SortableHeader label="Seat" active={sort.key === 'seatCode'} direction={sort.direction} onClick={() => sortBy('seatCode')} />
            <SortableHeader label="Location" active={sort.key === 'locationName'} direction={sort.direction} onClick={() => sortBy('locationName')} />
            <TableCell>Block / floor</TableCell>
            <SortableHeader label="Zone" active={sort.key === 'zoneName'} direction={sort.direction} onClick={() => sortBy('zoneName')} />
            <TableCell>Project allocation</TableCell>
            <SortableHeader label="Status" active={sort.key === 'status'} direction={sort.direction} onClick={() => sortBy('status')} />
            <TableCell>Readiness</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow></TableHead>
          <TableBody>{seats.map(seat => <TableRow key={seat.id} hover selected={selectedIds.includes(seat.id)} onClick={() => setDetailsSeat(seat)} sx={{ cursor: 'pointer' }}>
            <TableCell padding="checkbox" onClick={event => event.stopPropagation()}><Checkbox checked={selectedIds.includes(seat.id)} onChange={event => setSelectedIds(previous => event.target.checked ? [...previous, seat.id] : previous.filter(id => id !== seat.id))} inputProps={{ 'aria-label': `Select ${seat.seatCode}` }} /></TableCell>
            <TableCell><Typography fontWeight={700}>{seat.seatCode}</Typography><Typography variant="caption" color="text.secondary">No. {seat.seatNumber} · {seat.seatType}</Typography></TableCell>
            <TableCell>{seat.locationName}<Typography variant="caption" display="block" color="text.secondary">{seat.facilityName}</Typography></TableCell>
            <TableCell>{seat.blockName}<Typography variant="caption" display="block" color="text.secondary">{seat.floorName}</Typography></TableCell>
            <TableCell>{seat.zoneName}<Stack direction="row" gap={.6} alignItems="center"><Typography variant="caption" color="text.secondary">{seat.zoneType}</Typography>{seat.zoneType === 'ODC' && <Chip size="small" label="ODC" sx={{ height: 19, bgcolor: '#fff0e7', color: '#d9520a', fontWeight: 700 }} />}</Stack></TableCell>
            <TableCell>{seat.allocationStatus === 'ALLOCATED' ? <Box><Chip size="small" color="warning" label={seat.allocationType === 'SHARED_POOL' ? 'Shared pool' : 'Allocated'} /><Typography variant="body2" fontWeight={700} sx={{ mt: .6 }}>{seat.projectCode} · {seat.projectName}</Typography><Typography variant="caption" color="text.secondary">{seat.allocationFrom} → {seat.allocationTo || 'Open ended'}</Typography></Box> : <Chip size="small" variant="outlined" label="Unallocated" />}</TableCell>
            <TableCell><StatusChip status={seat.status} /></TableCell>
            <TableCell><Stack spacing={.6} alignItems="flex-start">{seat.bookable ? <Chip size="small" color="success" icon={<CheckCircleOutline />} label="Bookable" /> : <Chip size="small" label="Non-bookable" />}{seat.x == null || seat.y == null ? <Tooltip title="Seat does not have a position on the floor map"><Chip size="small" color="warning" variant="outlined" icon={<WarningAmberOutlined />} label="Unmapped" /></Tooltip> : <Chip size="small" variant="outlined" label="Mapped" />}</Stack></TableCell>
            <TableCell align="right" onClick={event => event.stopPropagation()}><Tooltip title="Seat actions"><IconButton size="small" onClick={event => openActions(event, seat)}><MoreVert /></IconButton></Tooltip></TableCell>
          </TableRow>)}</TableBody>
        </Table>
      </TableContainer>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider' }}>
        <Typography variant="body2" color="text.secondary">{inventory.data!.totalElements.toLocaleString()} seats · allocation state on {filters.allocationDate} · Page {inventory.data!.page + 1} of {Math.max(inventory.data!.totalPages, 1)}</Typography>
        <Stack direction="row" gap={1}><Button disabled={page === 0} onClick={() => setPage(value => value - 1)}>Previous</Button><Button disabled={inventory.data!.last} onClick={() => setPage(value => value + 1)}>Next</Button></Stack>
      </Stack>
    </Card>}
    {(action.isError || bulk.isError) && <Alert severity="error">{errorMessage(action.error ?? bulk.error)}</Alert>}
    {position.isError && <Alert severity="error">{errorMessage(position.error)}</Alert>}

    <Menu anchorEl={menuAnchor} open={!!menuAnchor} onClose={closeActions}>
      {menuSeat && <MenuItem onClick={() => { closeActions(); setDetailsSeat(menuSeat); }}><ListItemIcon><InfoOutlined fontSize="small" /></ListItemIcon><ListItemText>View details</ListItemText></MenuItem>}
      <Divider />
      {menuSeat?.status === 'ACTIVE' && <MenuItem onClick={() => chooseChange({ seat: menuSeat, type: 'bookability', bookable: !menuSeat.bookable })}>{menuSeat.bookable ? 'Make non-bookable' : 'Make bookable'}</MenuItem>}
      {menuSeat && !['ACTIVE', 'RETIRED', 'UNAVAILABLE'].includes(menuSeat.status) && <MenuItem onClick={() => chooseChange({ seat: menuSeat, type: 'status', action: 'activate' })}>Activate</MenuItem>}
      {menuSeat?.status === 'ACTIVE' && <MenuItem onClick={() => chooseChange({ seat: menuSeat, type: 'status', action: 'deactivate' })}>Deactivate</MenuItem>}
      {menuSeat?.status === 'RETIRED'
        ? <MenuItem onClick={() => chooseChange({ seat: menuSeat, type: 'status', action: 'restore' })}>Restore</MenuItem>
        : menuSeat?.status !== 'UNAVAILABLE' && <MenuItem sx={{ color: 'error.main' }} onClick={() => menuSeat && chooseChange({ seat: menuSeat, type: 'status', action: 'retire' })}>Retire</MenuItem>}
    </Menu>

    <Dialog open={!!pendingChange} onClose={() => !action.isPending && setPendingChange(undefined)} fullWidth maxWidth="xs">
      <DialogTitle>{changeLabel}?</DialogTitle>
      <DialogContent><Typography><b>{pendingChange?.seat.seatCode}</b> · {changeDescription}</Typography>{pendingChange?.seat.allocationStatus === 'ALLOCATED' && <Alert severity="warning" sx={{ mt: 2 }}>This seat currently has a project allocation. The allocation history will be retained.</Alert>}</DialogContent>
      <DialogActions><Button onClick={() => setPendingChange(undefined)} disabled={action.isPending}>Cancel</Button><Button variant="contained" color={pendingChange?.type === 'status' && pendingChange.action === 'retire' ? 'error' : 'primary'} disabled={action.isPending} onClick={() => pendingChange && action.mutate(pendingChange)}>{action.isPending ? 'Updating…' : changeLabel}</Button></DialogActions>
    </Dialog>
    <Dialog open={!!pendingBulk} onClose={() => !bulk.isPending && setPendingBulk(undefined)} fullWidth maxWidth="xs">
      <DialogTitle>{bulkLabel} {bulkTargets.length} seat{bulkTargets.length === 1 ? '' : 's'}?</DialogTitle>
      <DialogContent><Typography>{bulkTargets.length === selectedSeats.length ? 'This operation applies to every selected seat on the current page.' : `${selectedSeats.length - bulkTargets.length} selected seat(s) are already in, or are not eligible for, the requested state and will be skipped.`}</Typography>{bulkTargets.some(seat => seat.allocationStatus === 'ALLOCATED') && <Alert severity="warning" sx={{ mt: 2 }}>The applicable selection includes allocated seats. Allocation history will be retained.</Alert>}</DialogContent>
      <DialogActions><Button onClick={() => setPendingBulk(undefined)} disabled={bulk.isPending}>Cancel</Button><Button variant="contained" color={pendingBulk === 'retire' ? 'error' : 'primary'} disabled={bulk.isPending || !bulkTargets.length} onClick={() => pendingBulk && bulk.mutate({ seats: bulkTargets, operation: pendingBulk })}>{bulk.isPending ? 'Updating…' : bulkLabel}</Button></DialogActions>
    </Dialog>

    <SeatDetailsDrawer seat={detailsSeat} onClose={() => setDetailsSeat(undefined)} />
    <SeatMapEditor open={mapOpen} onClose={() => setMapOpen(false)} seats={seats} facility={selectedFacility} floor={selectedFloor} saving={position.isPending} onSave={(seat, x, y) => position.mutate({ seat, x, y })} />
    <Snackbar open={!!notice} autoHideDuration={3000} onClose={() => setNotice('')} message={notice} />
  </Stack>;
}

function SeatDetailsDrawer({ seat, onClose }: { seat?: SeatInventoryItem; onClose: () => void }) {
  const amenities = useMemo(() => {
    if (!seat?.amenitiesJson) return [];
    try {
      const parsed = JSON.parse(seat.amenitiesJson);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }, [seat?.amenitiesJson]);
  return <Drawer anchor="right" open={!!seat} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', sm: 460 }, p: 3 } }}>
    {seat && <Stack spacing={2.5}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
        <Box><Typography variant="overline" color="text.secondary">Seat details</Typography><Typography variant="h5">{seat.seatCode}</Typography><Typography color="text.secondary">Seat number {seat.seatNumber} · {seat.seatType}</Typography></Box>
        <IconButton onClick={onClose} aria-label="Close seat details"><Close /></IconButton>
      </Stack>
      <Stack direction="row" gap={1} flexWrap="wrap"><StatusChip status={seat.status} />{seat.bookable ? <Chip size="small" color="success" label="Bookable" /> : <Chip size="small" label="Non-bookable" />}{seat.allocationStatus === 'ALLOCATED' ? <Chip size="small" color="warning" label="Allocated" /> : <Chip size="small" variant="outlined" label="Unallocated" />}</Stack>
      {(seat.x == null || seat.y == null) && <Alert severity="warning">This seat is not positioned on the floor map. Map it before relying on the visual booking experience.</Alert>}
      <DetailSection title="Workplace">
        <Detail label="Location" value={seat.locationName} />
        <Detail label="Facility" value={seat.facilityName} />
        <Detail label="Block / floor" value={`${seat.blockName} / ${seat.floorName}`} />
        <Detail label="Zone" value={`${seat.zoneName} · ${seat.zoneType}`} />
        <Detail label="Classification" value={seat.classification} />
      </DetailSection>
      <DetailSection title="Map & configuration">
        <Detail label="Position" value={seat.x == null || seat.y == null ? 'Not mapped' : `${seat.x}, ${seat.y}`} />
        <Detail label="Facing" value={seat.facing || 'Not specified'} />
        <Detail label="Rotation" value={seat.rotationDegrees == null ? 'Not specified' : `${seat.rotationDegrees}°`} />
        <Detail label="Pod" value={seat.podCode || 'Not assigned'} />
        <Box><Typography variant="caption" color="text.secondary">Amenities</Typography><Stack direction="row" gap={.7} flexWrap="wrap" sx={{ mt: .6 }}>{amenities.length ? amenities.map(value => <Chip key={value} size="small" label={value} />) : <Typography variant="body2">None recorded</Typography>}</Stack></Box>
      </DetailSection>
      <DetailSection title="Effective allocation">
        {seat.allocationStatus === 'ALLOCATED' ? <><Detail label="Project" value={`${seat.projectCode} · ${seat.projectName}`} /><Detail label="Allocation type" value={seat.allocationType || 'Dedicated'} /><Detail label="Effective dates" value={`${seat.allocationFrom} → ${seat.allocationTo || 'Open ended'}`} /></> : <Typography variant="body2" color="text.secondary">No project allocation on the selected allocation date.</Typography>}
      </DetailSection>
      <Typography variant="caption" color="text.secondary">Seat ID: {seat.id} · Version {seat.version}</Typography>
    </Stack>}
  </Drawer>;
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <Box><Typography variant="subtitle2" sx={{ mb: 1.2 }}>{title}</Typography><Stack spacing={1.1}>{children}</Stack><Divider sx={{ mt: 2.5 }} /></Box>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return <Stack direction="row" justifyContent="space-between" gap={2}><Typography variant="body2" color="text.secondary">{label}</Typography><Typography variant="body2" fontWeight={600} textAlign="right">{value}</Typography></Stack>;
}

function SortableHeader({ label, active, direction, onClick }: { label: string; active: boolean; direction: 'asc' | 'desc'; onClick: () => void }) {
  return <TableCell><Button color="inherit" size="small" onClick={onClick} sx={{ minWidth: 0, p: 0, fontWeight: 700 }}>{label}{active ? direction === 'asc' ? ' ↑' : ' ↓' : ''}</Button></TableCell>;
}

function Filter({ label, value, options, onChange }: { label: string; value: string; options: string[][]; onChange: (value: string) => void }) {
  return <FormControl><InputLabel>{label}</InputLabel><Select value={value} label={label} onChange={event => onChange(event.target.value)}><MenuItem value="all">All {label.toLowerCase()}s</MenuItem>{options.map(([id, name]) => <MenuItem key={id} value={id}>{name}</MenuItem>)}</Select></FormControl>;
}
