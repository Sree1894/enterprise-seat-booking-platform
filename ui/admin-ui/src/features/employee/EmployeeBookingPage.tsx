import { ChairAlt, EditOutlined, EventAvailable, GridView, History, Logout, ViewList, Workspaces } from '@mui/icons-material';
import { Alert, AppBar, Avatar, Box, Button, ButtonGroup, Card, CardContent, Chip, FormControl, IconButton, InputLabel, MenuItem, Select, Snackbar, Stack, TextField, Toolbar, Tooltip, Typography } from '@mui/material';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { bookingApi } from '../../api/bookingApi';
import { errorMessage } from '../../api/client';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews';
import { useAuth } from '../../context/AuthContext';
import { useGlobalLocation } from '../../context/LocationContext';

const localDate = (offset = 0) => { const value = new Date(); value.setDate(value.getDate() + offset); value.setMinutes(value.getMinutes() - value.getTimezoneOffset()); return value.toISOString().slice(0, 10); };
const activeStatuses = ['RECEIVED', 'PROCESSING', 'CONFIRMED'];

export function EmployeeBookingPage() {
  const auth = useAuth(); const globalLocation = useGlobalLocation(); const queryClient = useQueryClient();
  const employeeId = auth.user!.email; const today = localDate(); const tomorrow = localDate(1);
  const [date, setDate] = useState(today); const [slot, setSlot] = useState('FULL_DAY'); const [seatId, setSeatId] = useState('');
  const [editingId, setEditingId] = useState(''); const [notice, setNotice] = useState('');
  const [seatView, setSeatView] = useState<'cards' | 'map'>('map');
  const [facility, setFacility] = useState(''); const [block, setBlock] = useState('');
  const [floor, setFloor] = useState(''); const [zone, setZone] = useState('all');
  const organizationIds = useMemo(() => Array.from(new Set(globalLocation.locations.map(location => location.organizationId))), [globalLocation.locations]);
  const projectQueries = useQueries({ queries: organizationIds.map(id => ({ queryKey: ['projects', id], queryFn: () => adminApi.projects(id), staleTime: 60_000 })) });
  const citiProject = projectQueries.flatMap(query => query.data ?? []).find(project => project.code.toUpperCase() === 'CITI');
  const bookings = useQuery({
    queryKey: ['employee-bookings', employeeId], queryFn: () => bookingApi.employeeBookings(employeeId),
    refetchInterval: query => (query.state.data ?? []).some(item => item.status === 'RECEIVED' || item.status === 'PROCESSING') ? 1_000 : false,
  });
  const activeBooking = bookings.data?.find(booking => activeStatuses.includes(booking.status) &&
    (editingId ? booking.bookingId === editingId : booking.bookingDate === date));
  const seats = useQuery({
    queryKey: ['employee-citi-seats', employeeId, citiProject?.id, date, slot],
    queryFn: () => bookingApi.floorSeats({ employeeId, projectId: citiProject!.id, date, slot }),
    enabled: !!citiProject,
  });
  const allAvailableSeats = seats.data ?? [];
  const facilities = useMemo(() => Array.from(new Set(allAvailableSeats.map(seat => seat.facilityName))), [allAvailableSeats]);
  const facilitySeats = allAvailableSeats.filter(seat => seat.facilityName === facility);
  const blocks = Array.from(new Set(facilitySeats.map(seat => seat.blockName)));
  const blockSeats = facilitySeats.filter(seat => seat.blockName === block);
  const floors = Array.from(new Set(blockSeats.map(seat => seat.floorName)));
  const floorSeats = blockSeats.filter(seat => seat.floorName === floor);
  const zones = Array.from(new Set(floorSeats.map(seat => seat.zoneName)));
  const availableSeats = floorSeats.filter(seat => zone === 'all' || seat.zoneName === zone);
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
  const layoutVariant = Array.from(`${facility}-${block}-${floor}`).reduce((sum, char) => sum + char.charCodeAt(0), 0) % 3;
  const selectedSeat = availableSeats.find(seat => seat.id === seatId && seat.selectable);
  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['employee-bookings', employeeId] }),
      queryClient.invalidateQueries({ queryKey: ['employee-citi-seats'] }),
    ]);
  };
  const save = useMutation({
    mutationFn: () => {
      if (!selectedSeat || !citiProject) throw new Error('Select an available seat');
      const body = { employeeId, projectId: citiProject.id, siteId: selectedSeat.facilityId, bookingDate: date, slot, preferredSeatId: selectedSeat.id };
      return editingId ? bookingApi.modify(editingId, body) : bookingApi.create(body);
    },
    onSuccess: async () => { setNotice(editingId ? 'Booking update accepted and is processing.' : 'Booking accepted and is processing.'); setEditingId(''); setSeatId(''); await refresh(); },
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

  return <Box sx={{ minHeight: '100vh' }}>
    <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider' }}><Toolbar sx={{ minHeight: 72 }}><Box sx={{ width: 36, height: 36, bgcolor: 'primary.main', color: '#fff', borderRadius: '11px 11px 11px 3px', display: 'grid', placeItems: 'center', mr: 1.2 }}><Workspaces fontSize="small" /></Box><Typography fontSize={20} fontWeight={800} sx={{ flex: 1 }}>SeatOps</Typography><Chip label="CITI project" color="warning" sx={{ mr: 2, fontWeight: 700 }} /><Avatar sx={{ width: 34, height: 34, bgcolor: '#292826', fontSize: 13 }}>KS</Avatar><Tooltip title="Sign out"><IconButton onClick={auth.logout} sx={{ ml: .5 }}><Logout /></IconButton></Tooltip></Toolbar></AppBar>
    <Box sx={{ maxWidth: 1220, mx: 'auto', p: { xs: 2, sm: 3, lg: 5 } }}><Stack spacing={3}>
      <Box><Typography color="text.secondary">Good day, {auth.user?.name}</Typography><Typography variant="h4" sx={{ mt: .5 }}>Book your project seat</Typography><Typography color="text.secondary" sx={{ mt: .8 }}>Only seats allocated to your CITI project are shown. Booking is limited to today or tomorrow.</Typography></Box>
      {bookings.isError && <Alert severity="error">{errorMessage(bookings.error)}</Alert>}
      {save.isError && <Alert severity="error">{errorMessage(save.error)}</Alert>}
      {cancel.isError && <Alert severity="error">{errorMessage(cancel.error)}</Alert>}
      {activeBooking && <Card sx={{ borderLeft: '4px solid', borderLeftColor: 'primary.main' }}><CardContent><Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" gap={2}><Box><Stack direction="row" gap={1} alignItems="center"><EventAvailable color="primary" /><Typography variant="h6">Your active booking</Typography><Chip size="small" color={activeBooking.status === 'CONFIRMED' ? 'success' : 'warning'} label={statusLabel} /></Stack><Typography fontWeight={750} fontSize={20} sx={{ mt: 2 }}>{activeBooking.seatNumber ?? selectedSeat?.seatCode ?? 'Seat confirmation pending'}</Typography><Typography sx={{ mt: .7 }}>{activeBooking.bookingDate} · {activeBooking.slot.replace('_', ' ')}</Typography></Box><Stack direction="row" alignItems="center" gap={1}><Button startIcon={<EditOutlined />} variant="outlined" disabled={activeBooking.status === 'PROCESSING'} onClick={startEdit}>Modify</Button><Button color="error" disabled={activeBooking.status === 'PROCESSING' || cancel.isPending} onClick={() => cancel.mutate(activeBooking.bookingId)}>Cancel booking</Button></Stack></Stack></CardContent></Card>}
      <Card><CardContent><Typography variant="h6">{editingId ? 'Modify booking' : 'Find a seat'}</Typography><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3,1fr)' }, gap: 2, mt: 2 }}><FormControl><InputLabel>Booking date</InputLabel><Select value={date} label="Booking date" onChange={event => { setDate(event.target.value); setSeatId(''); }}><MenuItem value={today}>Today · {today}</MenuItem><MenuItem value={tomorrow}>Tomorrow · {tomorrow}</MenuItem></Select></FormControl><FormControl><InputLabel>Time</InputLabel><Select value={slot} label="Time" onChange={event => { setSlot(event.target.value); setSeatId(''); }}><MenuItem value="FULL_DAY">Full day</MenuItem><MenuItem value="MORNING">Morning</MenuItem><MenuItem value="AFTERNOON">Afternoon</MenuItem></Select></FormControl><TextField disabled label="Project" value="CITI · Citi Banking" /></Box></CardContent></Card>
      {!!allAvailableSeats.length && <Card><CardContent><Typography variant="h6">Choose workplace</Typography><Typography variant="body2" color="text.secondary">Each facility and floor has its own floor plan.</Typography><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(4,1fr)' }, gap: 2, mt: 2 }}><FormControl><InputLabel>Facility</InputLabel><Select value={facility} label="Facility" onChange={event => { setFacility(event.target.value); setBlock(''); setFloor(''); setZone('all'); setSeatId(''); }}>{facilities.map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}</Select></FormControl><FormControl><InputLabel>Block</InputLabel><Select value={block} label="Block" onChange={event => { setBlock(event.target.value); setFloor(''); setZone('all'); setSeatId(''); }}>{blocks.map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}</Select></FormControl><FormControl><InputLabel>Floor</InputLabel><Select value={floor} label="Floor" onChange={event => { setFloor(event.target.value); setZone('all'); setSeatId(''); }}>{floors.map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}</Select></FormControl><FormControl><InputLabel>Zone</InputLabel><Select value={zone} label="Zone" onChange={event => { setZone(event.target.value); setSeatId(''); }}><MenuItem value="all">All zones</MenuItem>{zones.map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}</Select></FormControl></Box></CardContent></Card>}
      {!citiProject && projectQueries.some(query => query.isLoading) ? <LoadingState label="Loading your project…" /> : !citiProject ? <Alert severity="warning">CITI project is not configured. Ask the facility admin to create and allocate seats to project code CITI.</Alert> : seats.isLoading ? <LoadingState label="Finding CITI seats…" /> : seats.isError ? <ErrorState message={errorMessage(seats.error)} retry={() => seats.refetch()} /> : !availableSeats.length ? <Card><EmptyState title="No seats on this floor" description="Choose another facility, block, floor or zone to see available project seats." /></Card> : <Box><Stack direction="row" justifyContent="space-between" sx={{ mb: 1.5 }}><Box><Typography variant="h6">Project seats <Chip size="small" label={`${availableSeats.filter(seat => seat.selectable).length} available / ${availableSeats.length} total`} sx={{ ml: 1 }} /></Typography><Typography variant="body2" color="text.secondary">{facility} · {block} · {floor}{zone !== 'all' ? ` · ${zone}` : ''}</Typography></Box><ButtonGroup size="small"><Button variant={seatView === 'map' ? 'contained' : 'outlined'} startIcon={<GridView />} onClick={() => setSeatView('map')}>Floor map</Button><Button variant={seatView === 'cards' ? 'contained' : 'outlined'} startIcon={<ViewList />} onClick={() => setSeatView('cards')}>Cards</Button></ButtonGroup></Stack><Box sx={{ p: seatView === 'map' ? 3 : 0, border: seatView === 'map' ? '1px solid' : 0, borderColor: 'divider', borderRadius: 3, bgcolor: seatView === 'map' ? (layoutVariant === 0 ? '#fafafa' : layoutVariant === 1 ? '#fff8f3' : '#f6f8fb') : 'transparent', display: 'grid', gridTemplateColumns: seatView === 'map' ? { xs: 'repeat(2,1fr)', sm: `repeat(${layoutVariant === 0 ? 4 : layoutVariant === 1 ? 6 : 3},1fr)` } : { xs: '1fr', sm: 'repeat(2,1fr)', lg: 'repeat(3,1fr)' }, gap: layoutVariant === 1 ? 2.5 : 1.5 }}>{availableSeats.map((seat, index) => <Card key={seat.id} onClick={() => seat.selectable && setSeatId(seat.id)} sx={{ cursor: seat.selectable ? 'pointer' : 'not-allowed', opacity: seat.selectable || seatId === seat.id ? 1 : .65, borderColor: seatId === seat.id ? 'primary.main' : seat.availabilityStatus === 'AVAILABLE' ? '#2e7d32' : seat.availabilityStatus === 'HELD' ? '#ed6c02' : 'divider', bgcolor: seatId === seat.id ? '#fff0e7' : seat.availabilityStatus === 'AVAILABLE' ? '#e8f5e9' : seat.availabilityStatus === 'HELD' ? '#fff3e0' : '#eeeeee', textAlign: seatView === 'map' ? 'center' : 'left', ...(seatView === 'map' && layoutVariant === 2 && index % 3 === 0 ? { mt: 3 } : {}) }}><CardContent sx={{ p: seatView === 'map' ? 1.5 : 2 }}><ChairAlt color={seatId === seat.id ? 'primary' : seat.availabilityStatus === 'AVAILABLE' ? 'success' : 'disabled'} /><Typography fontWeight={750} fontSize={seatView === 'map' ? 12 : 14}>{seat.seatCode}</Typography><Typography variant="caption" color={seat.availabilityStatus === 'AVAILABLE' ? 'success.main' : seat.availabilityStatus === 'HELD' ? 'warning.main' : 'text.secondary'}>{seatId === seat.id ? 'SELECTED' : seat.availabilityStatus}</Typography>{seatView === 'cards' && <><Typography variant="body2" color="text.secondary">{seat.facilityName}</Typography><Typography variant="caption" color="text.secondary">{seat.blockName} · {seat.floorName} · {seat.zoneName}</Typography></>}</CardContent></Card>)}</Box></Box>}
      <Stack direction="row" justifyContent="flex-end" gap={1}>{editingId && <Button onClick={() => { setEditingId(''); setSeatId(''); }}>Discard changes</Button>}<Button variant="contained" size="large" disabled={!seatId || save.isPending || (!!activeBooking && !editingId)} onClick={() => save.mutate()}>{save.isPending ? 'Submitting…' : editingId ? 'Save changes' : 'Confirm booking'}</Button></Stack>
      <Card><CardContent><Stack direction="row" gap={1} alignItems="center" sx={{ mb: 2 }}><History color="primary" /><Typography variant="h6">Booking history</Typography></Stack>{!bookings.data?.length ? <Typography color="text.secondary">No previous bookings.</Typography> : <Stack divider={<Box sx={{ borderTop: '1px solid', borderColor: 'divider' }} />}>{bookings.data.map(booking => <Stack key={booking.bookingId} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" sx={{ py: 1.5 }}><Box><Typography fontWeight={700}>{booking.seatNumber ?? 'Seat confirmation pending'}</Typography><Typography variant="body2" color="text.secondary">{booking.bookingDate} · {booking.slot.replace('_', ' ')}</Typography>{booking.rejectionReason && <Typography variant="caption" color="error">{booking.rejectionReason}</Typography>}</Box><Chip size="small" label={booking.status} color={booking.status === 'CONFIRMED' ? 'success' : booking.status === 'REJECTED' || booking.status === 'FAILED' || booking.status === 'EXPIRED' ? 'error' : booking.status === 'CANCELLED' ? 'default' : 'warning'} /></Stack>)}</Stack>}</CardContent></Card>
      <Snackbar open={!!notice} autoHideDuration={3500} onClose={() => setNotice('')} message={notice} />
    </Stack></Box>
  </Box>;
}
