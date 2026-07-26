import { ChairAlt, EditOutlined, EventAvailable, GridView, History, Layers, Logout, Menu as MenuIcon, ViewList, Workspaces } from '@mui/icons-material';
import { Alert, AppBar, Avatar, Box, Button, ButtonGroup, Card, CardContent, Chip, Drawer, FormControl, IconButton, InputLabel, List, ListItemButton, ListItemIcon, ListItemText, MenuItem, Select, Snackbar, Stack, Toolbar, Tooltip, Typography } from '@mui/material';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { bookingApi, type BookingSeat } from '../../api/bookingApi';
import { errorMessage } from '../../api/client';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews';
import { ModernSeatLayout, type ZoneGeometry } from "../../components/ModernSeatLayout";
import { FloorPlan } from '../../components/FloorPlan';
import { ZoneFloorPlan } from '../../components/ZoneFloorPlan';
import zone1Geometry from '../../data/zone1.json';
import { useAuth } from '../../context/AuthContext';
import { useGlobalLocation } from '../../context/LocationContext';

const localDate = (offset = 0) => { const value = new Date(); value.setDate(value.getDate() + offset); value.setMinutes(value.getMinutes() - value.getTimezoneOffset()); return value.toISOString().slice(0, 10); };
const activeStatuses = ['RECEIVED', 'PROCESSING', 'CONFIRMED'];

export function EmployeeBookingPage() {
  const auth = useAuth(); const globalLocation = useGlobalLocation(); const queryClient = useQueryClient();
  const employeeId = auth.user!.email; const today = localDate(); const tomorrow = localDate(1);
  const [date, setDate] = useState(today); const [slot, setSlot] = useState('FULL_DAY'); const [seatId, setSeatId] = useState('');
  const [editingId, setEditingId] = useState(''); const [notice, setNotice] = useState('');
  const [seatView, setSeatView] = useState<'zone' | 'map' | 'cards'>('zone');
  const [page, setPage] = useState<'create' | 'bookings'>('bookings'); const [mobileNav, setMobileNav] = useState(false);
  const [facility, setFacility] = useState(''); const [block, setBlock] = useState('');
  const [floor, setFloor] = useState(''); const [zone, setZone] = useState('all');
  const organizationIds = useMemo(() => Array.from(new Set(globalLocation.locations.map(location => location.organizationId))), [globalLocation.locations]);
  const projectQueries = useQueries({ queries: organizationIds.map(id => ({ queryKey: ['projects', id], queryFn: () => adminApi.projects(id), staleTime: 60_000 })) });
  const employeeProjectCode = auth.user!.projectCode ?? 'CITI';
  const employeeProject = projectQueries.flatMap(query => query.data ?? []).find(project => project.code.toUpperCase() === employeeProjectCode.toUpperCase());
  const bookings = useQuery({
    queryKey: ['employee-bookings', employeeId], queryFn: () => bookingApi.employeeBookings(employeeId),
    refetchInterval: query => (query.state.data ?? []).some(item => item.status === 'RECEIVED' || item.status === 'PROCESSING') ? 1_000 : false,
  });
  const bookingStateVersion = (bookings.data ?? [])
    .map(booking => `${booking.bookingId}:${booking.status}:${booking.seatId ?? ''}:${booking.version}`)
    .join('|');
  useEffect(() => {
    if (!bookingStateVersion) return;
    void queryClient.invalidateQueries({ queryKey: ['employee-project-seats'] });
  }, [bookingStateVersion, queryClient]);
  const activeBooking = bookings.data?.find(booking => activeStatuses.includes(booking.status) &&
    (editingId ? booking.bookingId === editingId : booking.bookingDate === date));
  const confirmedBookingForDate = bookings.data?.find(booking => booking.status === 'CONFIRMED' && booking.bookingDate === date);
  const selectionLocked = !!confirmedBookingForDate && editingId !== confirmedBookingForDate.bookingId;
  const seats = useQuery({
    queryKey: ['employee-project-seats', employeeId, employeeProject?.id, date, slot],
    queryFn: () => bookingApi.floorSeats({ employeeId, projectId: employeeProject!.id, date, slot }),
    enabled: !!employeeProject,
  });
  const allAvailableSeats = seats.data ?? [];
  const sharedOverflow = allAvailableSeats.some(seat => !seat.projectCode);
  const facilities = useMemo(() => Array.from(new Set(allAvailableSeats.map(seat => seat.facilityName))), [allAvailableSeats]);
  const facilitySeats = allAvailableSeats.filter(seat => seat.facilityName === facility);
  const blocks = Array.from(new Set(facilitySeats.map(seat => seat.blockName)));
  const blockSeats = facilitySeats.filter(seat => seat.blockName === block);
  const floors = Array.from(new Set(blockSeats.map(seat => seat.floorName)));
  const floorSeats = blockSeats.filter(seat => seat.floorName === floor);
  const demoZoneName = 'ODC 01';
  const zones = Array.from(new Set([...floorSeats.map(seat => seat.zoneName), demoZoneName]));
  const demoZoneSelected = zone === demoZoneName && !floorSeats.some(seat => seat.zoneName === demoZoneName);
  const demoSeats = useMemo<BookingSeat[]>(() => Array.from({ length: 48 }, (_, index) => {
    const number = index + 1;
    const state = (number * 17 + 7) % 11;
    const availabilityStatus: BookingSeat['availabilityStatus'] = state < 5 ? 'AVAILABLE' : state < 9 ? 'BOOKED' : 'HELD';
    return {
      id: `demo-odc01-${number}`,
      seatNumber: `ODC01-${String(number).padStart(2, '0')}`,
      seatCode: `ODC01-${String(number).padStart(2, '0')}`,
      facilityId: facilitySeats[0]?.facilityId ?? 'demo-facility',
      facilityName: facility || 'Demo facility',
      blockName: block || 'Demo block',
      floorName: floor || 'Demo floor',
      zoneName: demoZoneName,
      projectCode: employeeProject?.code ?? employeeProjectCode,
      projectName: employeeProject?.name ?? employeeProjectCode,
      availabilityStatus,
      selectable: availabilityStatus === 'AVAILABLE',
    };
  }), [block, employeeProject?.code, employeeProject?.name, employeeProjectCode, facility, facilitySeats, floor]);
  const availableSeats = demoZoneSelected ? demoSeats : floorSeats.filter(seat => zone === 'all' || seat.zoneName === zone);
  const odc01FallbackView = /ODC[\s_-]*0?1/i.test(zone);
  const zone1FallbackView = /^ZONE[\s_-]*0?1$/i.test(zone.trim());
  const selectedZoneId = availableSeats.find(seat => seat.zoneName === zone)?.zoneId;
  const zoneLayout = useQuery({
    queryKey: ['zone-layout', selectedZoneId],
    queryFn: () => adminApi.zoneLayout(selectedZoneId!),
    enabled: !!selectedZoneId && zone !== 'all',
    retry: false,
  });
  const databaseGeometry = useMemo<ZoneGeometry | undefined>(() => {
    if (!zoneLayout.data?.geometryJson) return undefined;
    try { return JSON.parse(zoneLayout.data.geometryJson) as ZoneGeometry; }
    catch { return undefined; }
  }, [zoneLayout.data?.geometryJson]);
  const resolvedGeometry = zone1FallbackView ? zone1Geometry as unknown as ZoneGeometry : databaseGeometry;
  const detailedZoneView = odc01FallbackView || zone1FallbackView || !!databaseGeometry;
  const hasMappedSeats = availableSeats.some(seat => seat.x != null && seat.y != null);
  const useCardFallback = seatView === 'cards' || (!detailedZoneView && !hasMappedSeats);
  useEffect(() => {
    const nextFacility = facilities.includes(facility) ? facility : facilities[0] ?? '';
    const nextBlocks = Array.from(new Set(allAvailableSeats.filter(seat => seat.facilityName === nextFacility).map(seat => seat.blockName)));
    const nextBlock = nextBlocks.includes(block) ? block : nextBlocks[0] ?? '';
    const nextFloors = Array.from(new Set(allAvailableSeats.filter(seat => seat.facilityName === nextFacility && seat.blockName === nextBlock).map(seat => seat.floorName)));
    const nextFloor = nextFloors.includes(floor) ? floor : nextFloors[0] ?? '';
    if (nextFacility !== facility) setFacility(nextFacility);
    if (nextBlock !== block) setBlock(nextBlock);
    if (nextFloor !== floor) setFloor(nextFloor);
  }, [allAvailableSeats, facilities, facility, block, floor]);
  const selectedSeat = availableSeats.find(seat => seat.id === seatId && seat.selectable && !selectionLocked);
  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['employee-bookings', employeeId] }),
      queryClient.invalidateQueries({ queryKey: ['employee-project-seats'] }),
    ]);
  };
  const save = useMutation({
    mutationFn: () => {
      if (!selectedSeat || !employeeProject) throw new Error('Select an available seat');
      const body = { employeeId, projectId: employeeProject.id, siteId: selectedSeat.facilityId, bookingDate: date, slot, preferredSeatId: selectedSeat.id };
      return editingId ? bookingApi.modify(editingId, body) : bookingApi.create(body);
    },
    onSuccess: async () => { setNotice(editingId ? 'Booking update accepted and is processing.' : 'Booking accepted and is processing.'); setEditingId(''); setSeatId(''); setPage('bookings'); await refresh(); },
  });
  const cancel = useMutation({
    mutationFn: (bookingId: string) => bookingApi.cancel(bookingId, employeeId),
    onSuccess: async () => { setNotice('Booking cancelled.'); setEditingId(''); setSeatId(''); await refresh(); },
  });
  const startEdit = () => {
    if (!activeBooking) return;
    setEditingId(activeBooking.bookingId); setDate(activeBooking.bookingDate); setSlot(activeBooking.slot);
    setSeatId(activeBooking.preferredSeatId ?? activeBooking.seatId ?? '');
  };
  const statusLabel = activeBooking?.status === 'CONFIRMED' ? 'Confirmed' : 'Processing';
  const viewToggle = <ButtonGroup size="small" sx={{ height: 32, '& .MuiButton-root': { minHeight: 32, px: 1.25, fontSize: 10.5 }, '& .MuiButton-startIcon': { mr: .55 }, '& .MuiSvgIcon-root': { fontSize: 15 } }}>
    <Button variant={seatView === 'zone' ? 'contained' : 'outlined'} startIcon={<Layers />} onClick={() => { setSeatView('zone'); if (zone === 'all' && zones.length) { setZone(zones[0]); setSeatId(''); } }}>Zone view</Button>
    <Button variant={seatView === 'map' ? 'contained' : 'outlined'} startIcon={<GridView />} onClick={() => setSeatView('map')}>Full floor</Button>
    <Button variant={seatView === 'cards' ? 'contained' : 'outlined'} startIcon={<ViewList />} onClick={() => setSeatView('cards')}>Cards</Button>
  </ButtonGroup>;

  const drawerWidth = 220;
  const navigation = <Box sx={{ height: '100%', p: 2, display: 'flex', flexDirection: 'column', bgcolor: '#fff' }}>
    <Stack direction="row" alignItems="center" spacing={1.2} sx={{ px: 1, py: 1.2, mb: 2.5 }}>
      <Box sx={{ width: 36, height: 36, bgcolor: 'primary.main', color: '#fff', borderRadius: '11px 11px 11px 3px', display: 'grid', placeItems: 'center' }}><Workspaces fontSize="small" /></Box>
      <Box><Typography fontSize={20} fontWeight={800}>SeatOps</Typography><Typography variant="caption" color="text.secondary">Employee workspace</Typography></Box>
    </Stack>
    <Typography variant="overline" color="text.secondary" fontWeight={800} sx={{ px: 1.4, mb: .7, fontSize: 9.5, letterSpacing: '.12em' }}>Workspace</Typography>
    <List disablePadding sx={{ display: 'grid', gap: .7 }}>
      <ListItemButton aria-current={page === 'bookings' ? 'page' : undefined} selected={page === 'bookings'} onClick={() => { setPage('bookings'); setMobileNav(false); }}
        sx={{ borderRadius: 2.2, minHeight: 42, color: 'text.secondary',
          '& .MuiListItemIcon-root, & .MuiListItemText-primary': { color: 'inherit' },
          '&&.Mui-selected': { bgcolor: 'primary.main', color: '#fff !important' },
          '&&.Mui-selected:hover': { bgcolor: 'primary.dark', color: '#fff !important' },
          '&:not(.Mui-selected):hover': { bgcolor: '#fff7f2', color: 'primary.dark' } }}>
        <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}><History fontSize="small" /></ListItemIcon><ListItemText primary="My bookings" primaryTypographyProps={{ fontSize: 12.5, fontWeight: page === 'bookings' ? 750 : 650 }} />
      </ListItemButton>
      <ListItemButton aria-current={page === 'create' ? 'page' : undefined} selected={page === 'create'} onClick={() => { setPage('create'); setMobileNav(false); }}
        sx={{ borderRadius: 2.2, minHeight: 42, color: 'text.secondary',
          '& .MuiListItemIcon-root, & .MuiListItemText-primary': { color: 'inherit' },
          '&&.Mui-selected': { bgcolor: 'primary.main', color: '#fff !important' },
          '&&.Mui-selected:hover': { bgcolor: 'primary.dark', color: '#fff !important' },
          '&:not(.Mui-selected):hover': { bgcolor: '#fff7f2', color: 'primary.dark' } }}>
        <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}><ChairAlt fontSize="small" /></ListItemIcon><ListItemText primary="Book a desk" primaryTypographyProps={{ fontSize: 12.5, fontWeight: page === 'create' ? 750 : 650 }} />
      </ListItemButton>
    </List>
    <Box sx={{ mt: 'auto', mb: 1.2, p: 1.4, border: '1px solid #eee9e4', borderRadius: 2.2, bgcolor: '#fffaf7' }}>
      <Typography sx={{ fontSize: 10.5, fontWeight: 750, color: '#7d4b2d' }}>Booking made simple</Typography>
      <Typography sx={{ fontSize: 9.5, color: 'text.secondary', lineHeight: 1.5, mt: .4 }}>Choose a date, location and any green desk on the map.</Typography>
    </Box>
    <Box sx={{ p: 1.2, borderRadius: 2, bgcolor: '#f8fafc' }}><Stack direction="row" spacing={1} alignItems="center"><Avatar sx={{ width: 34, height: 34, bgcolor: '#292826', fontSize: 11 }}>KS</Avatar><Box sx={{ flex: 1, minWidth: 0 }}><Typography fontSize={11.5} fontWeight={700} noWrap>{auth.user?.name}</Typography><Typography fontSize={9.5} color="text.secondary" noWrap>{auth.user?.email}</Typography></Box><Tooltip title="Sign out"><IconButton size="small" onClick={auth.logout}><Logout fontSize="small" /></IconButton></Tooltip></Stack></Box>
  </Box>;

  return <Box sx={{
    minHeight: '100vh', bgcolor: '#f7f8fa', fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
    '& .MuiTypography-root, & .MuiButton-root, & .MuiInputBase-root, & .MuiInputLabel-root, & .MuiChip-root, & .MuiAlert-root': {
      fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
    },
    '& .MuiTypography-h1, & .MuiTypography-h4': { fontSize: { xs: 23, sm: 27 }, lineHeight: 1.2, fontWeight: 720, letterSpacing: '-.035em' },
    '& .MuiTypography-h5': { fontSize: 18, lineHeight: 1.3, fontWeight: 750, letterSpacing: '-.02em' },
    '& .MuiTypography-h6': { fontSize: 15, lineHeight: 1.35, fontWeight: 720, letterSpacing: '-.015em' },
    '& .MuiTypography-body1': { fontSize: 13, lineHeight: 1.5 },
    '& .MuiTypography-body2': { fontSize: 12, lineHeight: 1.5 },
    '& .MuiTypography-caption': { fontSize: 10.5, lineHeight: 1.4 },
    '& .MuiTypography-overline': { fontSize: 9.5, lineHeight: 1.5, letterSpacing: '.12em', fontWeight: 750 },
    '& .MuiInputLabel-root': { fontSize: 11.5 },
    '& .MuiSelect-select, & .MuiInputBase-input': { fontSize: 12, lineHeight: 1.4 },
    '& .MuiFormControl-root .MuiOutlinedInput-root': { minHeight: 40, borderRadius: '9px' },
    '& .MuiButton-root': {
      minHeight: 36, px: 1.8, borderRadius: '9px', fontSize: 11.5, fontWeight: 700,
      lineHeight: 1.3, letterSpacing: 0, textTransform: 'none', boxShadow: 'none',
    },
    '& .MuiButton-contained': {
      bgcolor: 'primary.main', color: '#fff',
      '&:hover': { bgcolor: 'primary.dark', boxShadow: 'none' },
      '&.Mui-disabled': { bgcolor: '#e4e1dd', color: '#99958f' },
    },
    '& .MuiButton-outlined': {
      borderColor: '#d9d5cf', color: '#5f5b55', bgcolor: '#fff',
      '&:hover': { borderColor: 'primary.main', color: 'primary.dark', bgcolor: '#fff7f2' },
    },
    '& .MuiButton-text': {
      color: 'primary.dark',
      '&:hover': { bgcolor: '#fff0e7' },
    },
    '& .MuiButton-sizeLarge': { minHeight: 42, px: 2.4, fontSize: 12.5 },
    '& .MuiButton-sizeSmall': { minHeight: 32, px: 1.35, fontSize: 10.5 },
    '& .MuiButtonGroup-root': { borderRadius: '9px', overflow: 'hidden' },
    '& .MuiButtonGroup-root .MuiButton-root': { borderRadius: 0, minHeight: 34 },
    '& .MuiChip-root': { height: 25, borderRadius: '7px' },
    '& .MuiChip-label': { fontSize: 10, lineHeight: 1.2, fontWeight: 650 },
    '& .MuiAlert-root': { fontSize: 11.5, lineHeight: 1.45, borderRadius: '9px' },
    '& .MuiListItemText-primary': { fontSize: 12.5, lineHeight: 1.35 },
  }}>
    <AppBar position="fixed" color="inherit" elevation={0} sx={{ display: { md: 'none' }, borderBottom: '1px solid', borderColor: 'divider' }}><Toolbar><IconButton onClick={() => setMobileNav(true)}><MenuIcon /></IconButton><Typography fontWeight={800} sx={{ ml: 1 }}>SeatOps</Typography></Toolbar></AppBar>
    <Drawer variant="temporary" open={mobileNav} onClose={() => setMobileNav(false)} ModalProps={{ keepMounted: true }} sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: drawerWidth } }}>{navigation}</Drawer>
    <Drawer variant="permanent" sx={{ display: { xs: 'none', md: 'block' }, '& .MuiDrawer-paper': { width: drawerWidth, borderColor: '#e5e7eb' } }}>{navigation}</Drawer>

    <Box component="main" sx={{ ml: { md: `${drawerWidth}px` }, pt: { xs: '64px', md: 0 }, minHeight: '100vh' }}>
      <Box sx={{ px: { xs: 2, sm: 3, lg: 4 }, py: 3, maxWidth: 1500, mx: 'auto' }}>
        <Stack spacing={2}>
          {page === 'bookings' ? <Box>
            <Typography component="h1" sx={{ fontSize: { xs: 23, sm: 27 }, fontWeight: 720, letterSpacing: '-.035em' }}>My bookings</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: .35 }}>View your current reservation and manage upcoming workplace bookings.</Typography>
          </Box> :
            <Box>
              <Box>
                <Typography component="h1" sx={{ fontSize: { xs: 23, sm: 27 }, fontWeight: 720, letterSpacing: '-.035em' }}>
                  {editingId ? 'Choose a new desk' : 'Choose your desk'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: .35 }}>
                  Pick an available workspace for your project day. Your selection is held while you confirm.
                </Typography>
              </Box>
            </Box>}
          {bookings.isError && <Alert severity="error">{errorMessage(bookings.error)}</Alert>}
          {save.isError && <Alert severity="error">{errorMessage(save.error)}</Alert>}
          {cancel.isError && <Alert severity="error">{errorMessage(cancel.error)}</Alert>}

          {page === 'bookings' ? <>
            {activeBooking ? <Card sx={{ border: '1px solid', borderColor: activeBooking.status === 'CONFIRMED' ? 'success.light' : 'warning.light', bgcolor: activeBooking.status === 'CONFIRMED' ? '#f0fdf4' : '#fff7ed' }}><CardContent><Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'stretch', sm: 'center' }} gap={2}><EventAvailable color={activeBooking.status === 'CONFIRMED' ? 'success' : 'warning'} sx={{ fontSize: 34 }} /><Box sx={{ flex: 1 }}><Typography variant="caption" color="text.secondary">CURRENT BOOKING</Typography><Stack direction="row" gap={1} alignItems="center" flexWrap="wrap"><Typography variant="h5" fontWeight={800}>{activeBooking.seatNumber ?? 'Seat confirmation pending'}</Typography><Chip size="small" color={activeBooking.status === 'CONFIRMED' ? 'success' : 'warning'} label={statusLabel} /></Stack><Typography color="text.secondary">{activeBooking.bookingDate} · {activeBooking.slot.replace('_', ' ')}</Typography></Box><Stack direction="row" gap={1}><Button startIcon={<EditOutlined />} variant="outlined" disabled={activeBooking.status === 'PROCESSING'} onClick={() => { startEdit(); setPage('create'); }}>Modify</Button><Button color="error" disabled={activeBooking.status === 'PROCESSING' || cancel.isPending} onClick={() => cancel.mutate(activeBooking.bookingId)}>Cancel</Button></Stack></Stack></CardContent></Card> : <Card><Box sx={{ textAlign: 'center', py: 5, px: 2 }}><Box sx={{ width: 54, height: 54, borderRadius: '50%', bgcolor: '#fff0e7', color: 'primary.main', display: 'grid', placeItems: 'center', mx: 'auto', mb: 1.5 }}><ChairAlt /></Box><Typography fontSize={16} fontWeight={750}>No active booking</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .5, mb: 2 }}>Choose an available desk for your next workplace day.</Typography><Button variant="contained" startIcon={<ChairAlt />} onClick={() => setPage('create')}>Book a desk</Button></Box></Card>}
            <Card><CardContent><Stack direction="row" gap={1} alignItems="center" sx={{ mb: 2 }}><History color="primary" /><Typography variant="h6">Booking history</Typography></Stack>{!bookings.data?.length ? <Typography color="text.secondary">No previous bookings.</Typography> : <Stack divider={<Box sx={{ borderTop: '1px solid', borderColor: 'divider' }} />}>{bookings.data.map(booking => <Stack key={booking.bookingId} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" sx={{ py: 1.5 }}><Box><Typography fontWeight={700}>{booking.seatNumber ?? 'Seat confirmation pending'}</Typography><Typography variant="body2" color="text.secondary">{booking.bookingDate} · {booking.slot.replace('_', ' ')}</Typography>{booking.rejectionReason && <Typography variant="caption" color="error">{booking.rejectionReason}</Typography>}</Box><Chip size="small" label={booking.status} color={booking.status === 'CONFIRMED' ? 'success' : booking.status === 'REJECTED' || booking.status === 'FAILED' || booking.status === 'EXPIRED' ? 'error' : booking.status === 'CANCELLED' ? 'default' : 'warning'} /></Stack>)}</Stack>}</CardContent></Card>
          </> : <>
            <Card sx={{ border: '1px solid #e5e7eb', boxShadow: '0 6px 20px rgba(15,23,42,.06)' }}><CardContent sx={{ py: '14px !important' }}><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,1fr)', lg: allAvailableSeats.length ? '1.1fr .9fr 1.25fr 1fr 1fr 1fr' : '1fr 1fr' }, gap: 1.2 }}>
              <FormControl size="small"><InputLabel>Booking date</InputLabel><Select value={date} label="Booking date" onChange={event => { setDate(event.target.value); setSeatId(''); }}><MenuItem value={today}>Today · {today}</MenuItem><MenuItem value={tomorrow}>Tomorrow · {tomorrow}</MenuItem></Select></FormControl>
              <FormControl size="small"><InputLabel>Time</InputLabel><Select value={slot} label="Time" onChange={event => { setSlot(event.target.value); setSeatId(''); }}><MenuItem value="FULL_DAY">Full day</MenuItem><MenuItem value="MORNING">Morning</MenuItem><MenuItem value="AFTERNOON">Afternoon</MenuItem></Select></FormControl>
              {!!allAvailableSeats.length && <><FormControl size="small"><InputLabel>Facility</InputLabel><Select value={facility} label="Facility" onChange={event => { setFacility(event.target.value); setBlock(''); setFloor(''); setZone('all'); setSeatId(''); }}>{facilities.map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}</Select></FormControl><FormControl size="small"><InputLabel>Block</InputLabel><Select value={block} label="Block" onChange={event => { setBlock(event.target.value); setFloor(''); setZone('all'); setSeatId(''); }}>{blocks.map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}</Select></FormControl><FormControl size="small"><InputLabel>Floor</InputLabel><Select value={floor} label="Floor" onChange={event => { setFloor(event.target.value); setZone('all'); setSeatId(''); }}>{floors.map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}</Select></FormControl><FormControl size="small"><InputLabel>Zone</InputLabel><Select value={zone} label="Zone" onChange={event => { setZone(event.target.value); setSeatId(''); }}><MenuItem value="all">All zones</MenuItem>{zones.map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}</Select></FormControl></>}
            </Box></CardContent></Card>
            {selectionLocked && <Alert severity="info">You already have a confirmed booking for {date}. Open My bookings and choose Modify to change it.</Alert>}
            {!employeeProject && projectQueries.some(query => query.isLoading) ? <LoadingState label="Loading your project…" /> : !employeeProject ? <Alert severity="warning">{employeeProjectCode} project is not configured. Ask the facility admin to create and allocate seats to project code {employeeProjectCode}.</Alert> : seats.isLoading ? <LoadingState label={`Finding ${employeeProjectCode} seats…`} /> : seats.isError ? <ErrorState message={errorMessage(seats.error)} retry={() => seats.refetch()} /> : !availableSeats.length ? <Card><EmptyState title="No seats on this floor" description="Choose another facility, block, floor or zone." /></Card> : <Box>{sharedOverflow && <Alert severity="info" sx={{ mb: .7 }}>All {employeeProjectCode} project seats are booked or held. Unallocated shared-area seats are now available.</Alert>}{demoZoneSelected && <Alert severity="info" sx={{ mb: .7 }}>ODC 01 is being shown with preview data because it is not configured in the database yet. Seat booking is disabled for this demo zone.</Alert>}{useCardFallback && seatView !== 'cards' && <Alert severity="info" sx={{ mb: .7 }}>This area has no mapped floor-plan coordinates yet, so seats are shown as cards.</Alert>}{(seatView !== 'zone' || !detailedZoneView) && <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent={seatView === 'zone' ? 'flex-end' : 'space-between'} alignItems={{ sm: 'center' }} gap={1} sx={{ mb: 1.2 }}>{seatView !== 'zone' && <Box><Typography variant="h6">{sharedOverflow ? 'Project and shared seats' : 'Project seats'} <Chip size="small" label={`${availableSeats.filter(seat => seat.selectable).length} available / ${availableSeats.length} total`} sx={{ ml: 1 }} /></Typography><Typography variant="body2" color="text.secondary">{facility} · {block} · {floor}{zone !== 'all' ? ` · ${zone}` : ''}</Typography></Box>}{viewToggle}</Stack>}
              {useCardFallback ? <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,1fr)', lg: 'repeat(3,1fr)' }, gap: 1.5 }}>{availableSeats.map(seat => <Card key={seat.id} onClick={() => !selectionLocked && seat.selectable && setSeatId(seat.id)} sx={{ cursor: !selectionLocked && seat.selectable ? 'pointer' : 'not-allowed', opacity: !selectionLocked && (seat.selectable || seatId === seat.id) ? 1 : .65, borderColor: !selectionLocked && seatId === seat.id ? 'primary.main' : 'divider' }}><CardContent><ChairAlt color={!selectionLocked && seatId === seat.id ? 'primary' : seat.selectable ? 'success' : 'disabled'} /><Typography fontWeight={750}>{seat.seatCode}</Typography><Typography variant="caption">{!selectionLocked && seatId === seat.id ? 'SELECTED' : seat.availabilityStatus}</Typography><Typography variant="body2" color="text.secondary">{seat.zoneName}</Typography></CardContent></Card>)}</Box>
                : seatView === 'map' ? <FloorPlan seats={selectionLocked ? availableSeats.map(seat => ({ ...seat, selectable: false })) : availableSeats} selectedId={selectionLocked ? '' : seatId} onSelect={id => !selectionLocked && setSeatId(id)} facility={facility} floor={floor} />
                  : zone === 'all' ? <Card><EmptyState title="Choose a zone" description="Select a zone to see its focused seat map." /></Card> : detailedZoneView
                    ? <ModernSeatLayout seats={selectionLocked ? availableSeats.map(seat => ({ ...seat, selectable: false })) : availableSeats} selectedId={selectionLocked ? '' : seatId} onSelect={id => !selectionLocked && setSeatId(id)} viewControls={viewToggle} geometry={resolvedGeometry}
                        bookingDate={date} bookingSlot={slot} reserveDisabled={demoZoneSelected || selectionLocked || !seatId || (!!activeBooking && !editingId)}
                        reservePending={save.isPending} onReserve={() => save.mutate()} />
                    : <ZoneFloorPlan seats={selectionLocked ? availableSeats.map(seat => ({ ...seat, selectable: false })) : availableSeats} selectedId={selectionLocked ? '' : seatId} onSelect={id => !selectionLocked && setSeatId(id)} facility={facility} floor={floor} zone={zone} />}
            </Box>}
            {!(seatView === 'zone' && detailedZoneView) && <Stack direction="row" justifyContent="flex-end" gap={1}>{editingId && <Button onClick={() => { setEditingId(''); setSeatId(''); }}>Discard changes</Button>}<Button variant="contained" size="large" disabled={demoZoneSelected || selectionLocked || !seatId || save.isPending || (!!activeBooking && !editingId)} onClick={() => save.mutate()}>{demoZoneSelected ? 'Demo preview only' : save.isPending ? 'Submitting…' : editingId ? 'Save changes' : 'Confirm booking'}</Button></Stack>}
          </>}
        </Stack>
      </Box>
    </Box>
    <Snackbar open={!!notice} autoHideDuration={3500} onClose={() => setNotice('')} message={notice} />
  </Box>;
}
