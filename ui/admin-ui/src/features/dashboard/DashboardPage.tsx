import { Add, ArrowForward, EventAvailable, FileDownloadOutlined, NotificationsActiveOutlined, PeopleAltOutlined, UploadFile, WorkspacesOutlined } from '@mui/icons-material';
import { Alert, Box, Button, Card, CardContent, Chip, FormControl, InputLabel, LinearProgress, MenuItem, Select, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { useQueries, useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import { bookingApi } from '../../api/bookingApi';
import { errorMessage } from '../../api/client';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews';
import { useGlobalLocation } from '../../context/LocationContext';

const localDate = (offset = 0) => {
  const value = new Date();
  value.setDate(value.getDate() + offset);
  value.setMinutes(value.getMinutes() - value.getTimezoneOffset());
  return value.toISOString().slice(0, 10);
};

export function DashboardPage() {
  const navigate = useNavigate();
  const globalLocation = useGlobalLocation();
  const locationId = globalLocation.selectedId || 'all'; const setLocationId = globalLocation.setSelectedId;
  const [facilityId, setFacilityId] = useState('all'); const [zoneType, setZoneType] = useState('all'); const [view, setView] = useState<'table' | 'floor'>('table');
  const today = localDate(); const tomorrow = localDate(1);
  const capacity = useQuery({ queryKey: ['capacity'], queryFn: () => adminApi.capacity() });
  const inventory = useQuery({ queryKey: ['dashboard-inventory', locationId, today], queryFn: () => adminApi.seatInventory({ locationId: locationId === 'all' ? undefined : locationId, allocationDate: today, page: 0, size: 500 }) });
  const todayBookings = useQuery({ queryKey: ['booking-overview', today], queryFn: () => bookingApi.overview(today) });
  const tomorrowBookings = useQuery({ queryKey: ['booking-overview', tomorrow], queryFn: () => bookingApi.overview(tomorrow) });
  const organizationIds = useMemo(() => Array.from(new Set((globalLocation.selected ? [globalLocation.selected] : globalLocation.locations).map(item => item.organizationId))), [globalLocation.locations, globalLocation.selected]);
  const projectQueries = useQueries({ queries: organizationIds.map(id => ({ queryKey: ['projects', id], queryFn: () => adminApi.projects(id), staleTime: 60_000 })) });
  const projects = useMemo(() => projectQueries.flatMap(query => query.data ?? []), [projectQueries]);
  const allocationQueries = useQueries({ queries: projects.map(project => ({ queryKey: ['allocations', project.id], queryFn: () => adminApi.allocations(project.id), staleTime: 30_000 })) });
  const allocations = allocationQueries.flatMap(query => query.data ?? []).filter(allocation => allocation.status === 'ACTIVE');

  const allRows = capacity.data ?? [];
  const locations = useMemo(() => Array.from(new Map(allRows.map(row => [row.locationId, row.locationName])).entries()), [allRows]);
  const facilities = useMemo(() => Array.from(new Map(allRows.filter(row => locationId === 'all' || row.locationId === locationId).map(row => [row.facilityId, row.facilityName])).entries()), [allRows, locationId]);
  const zoneTypes = useMemo(() => Array.from(new Set(allRows.map(row => row.zoneType))).sort(), [allRows]);
  const rows = allRows.filter(row => (locationId === 'all' || row.locationId === locationId) && (facilityId === 'all' || row.facilityId === facilityId) && (zoneType === 'all' || row.zoneType === zoneType));
  const scopedFacilityIds = new Set(rows.map(row => row.facilityId));
  const scopedInventory = (inventory.data?.content ?? []).filter(seat => (facilityId === 'all' || seat.facilityId === facilityId) && (zoneType === 'all' || seat.zoneType === zoneType));
  const scopedTodayProjects = (todayBookings.data?.projects ?? []).filter(item => {
    const allocation = allocations.find(value => value.projectId === item.projectId);
    return facilityId === 'all' || allocation?.facilityId === facilityId;
  });
  const scopedRecent = (todayBookings.data?.recent ?? []).filter(item => scopedFacilityIds.has(item.siteId));
  const totals = rows.reduce((value, row) => ({
    total: value.total + row.totalSeats,
    bookable: value.bookable + row.bookableSeats,
    attention: value.attention + row.maintenanceSeats + row.inactiveSeats,
  }), { total: 0, bookable: 0, attention: 0 });
  const allocated = scopedInventory.filter(seat => seat.allocationStatus === 'ALLOCATED').length;
  const shared = scopedInventory.filter(seat => seat.allocationStatus === 'UNALLOCATED' && seat.bookable).length;
  const confirmed = scopedTodayProjects.reduce((sum, item) => sum + item.confirmed, 0);
  const pending = scopedTodayProjects.reduce((sum, item) => sum + item.pending, 0);
  const rejected = scopedTodayProjects.reduce((sum, item) => sum + item.rejected, 0);
  const occupancy = totals.bookable ? Math.round(confirmed / totals.bookable * 100) : 0;
  const successRate = confirmed + rejected ? Math.round(confirmed / (confirmed + rejected) * 100) : 100;
  const projectRows = projects.map((project, index) => {
    const projectAllocations = allocations.filter(allocation => allocation.projectId === project.id && (facilityId === 'all' || allocation.facilityId === facilityId));
    const seats = projectAllocations.reduce((sum, allocation) => sum + allocation.totalSeats, 0);
    const bookings = scopedTodayProjects.find(item => item.projectId === project.id);
    return { project, seats, booked: bookings?.confirmed ?? 0, pending: bookings?.pending ?? 0, rejected: bookings?.rejected ?? 0, facility: projectAllocations[0]?.facilityName ?? 'Not allocated', loading: allocationQueries[index]?.isLoading };
  }).filter(row => row.seats || row.booked || row.loading).sort((a, b) => b.booked - a.booked || a.project.name.localeCompare(b.project.name));
  const alerts = [
    ...projectRows.filter(row => row.seats > 0 && row.booked + row.pending >= row.seats).map(row => `${row.project.code} has reached its project-seat allocation.`),
    ...projectRows.filter(row => row.seats === 0).map(row => `${row.project.code} has no active seat allocation.`),
    ...(totals.attention ? [`${totals.attention} seats require maintenance or activation.`] : []),
    ...(rejected ? [`${rejected} booking requests were rejected or failed today.`] : []),
    ...(!shared ? ['No unallocated shared seats are currently available.'] : []),
  ].slice(0, 5);
  const selectedLocation = globalLocation.selected?.name ?? (locationId === 'all' ? 'All locations' : locations.find(([id]) => id === locationId)?.[1] ?? 'Location');

  if (capacity.isLoading || inventory.isLoading) return <LoadingState />;
  if (capacity.isError || inventory.isError) return <ErrorState message={errorMessage(capacity.error || inventory.error)} retry={() => { capacity.refetch(); inventory.refetch(); }} />;

  return <Stack spacing={3}>
    <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" gap={2} alignItems={{ md: 'flex-start' }}>
      <Box><Typography variant="body2" color="text.secondary">Workplace administration / Overview</Typography><Typography variant="h4" sx={{ mt: .6 }}>{selectedLocation} operations</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Live capacity, booking demand and project allocation health for {today}.</Typography></Box>
      <Stack direction="row" gap={1.2}><Button variant="outlined" color="secondary" startIcon={<UploadFile />} onClick={() => navigate('/operations')}>Import seats</Button><Button variant="contained" startIcon={<Add />} onClick={() => navigate('/workplaces')}>Add facility</Button></Stack>
    </Stack>

    {(todayBookings.isError || tomorrowBookings.isError) && <Alert severity="warning">Booking-service metrics are temporarily unavailable. Capacity and allocation data are still current.</Alert>}

    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,1fr)', xl: 'repeat(4,1fr)' }, gap: 2 }}>
      {[
        { label: 'Today confirmed', value: confirmed, note: `${pending} pending · ${successRate}% success`, icon: <EventAvailable /> },
        { label: 'Current occupancy', value: `${occupancy}%`, note: `${confirmed} bookings / ${totals.bookable} bookable`, icon: <PeopleAltOutlined /> },
        { label: 'Project allocated', value: allocated, note: `${shared} shared seats available`, icon: <WorkspacesOutlined /> },
        { label: 'Attention needed', value: totals.attention + rejected, note: `${totals.attention} seats · ${rejected} bookings`, icon: <NotificationsActiveOutlined /> },
      ].map(item => <Card key={item.label}><CardContent sx={{ p: 2.3, '&:last-child': { pb: 2.3 } }}><Stack direction="row" justifyContent="space-between" alignItems="flex-start"><Box><Typography color="text.secondary" variant="body2">{item.label}</Typography><Typography variant="h3" sx={{ fontSize: 30, mt: .6, fontWeight: 700 }}>{typeof item.value === 'number' ? item.value.toLocaleString() : item.value}</Typography></Box><Box sx={{ width: 36, height: 36, borderRadius: 2, bgcolor: '#fff0e7', color: 'primary.main', display: 'grid', placeItems: 'center' }}>{item.icon}</Box></Stack><Typography color="text.secondary" variant="caption">{item.note}</Typography></CardContent></Card>)}
    </Box>

    <Stack direction={{ xs: 'column', lg: 'row' }} gap={2} alignItems={{ lg: 'end' }}><FormControl sx={{ minWidth: 210 }}><InputLabel>Location</InputLabel><Select value={locationId} label="Location" onChange={event => { setLocationId(event.target.value); setFacilityId('all'); }}><MenuItem value="all">All locations</MenuItem>{globalLocation.locations.map(item => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}</Select></FormControl><FormControl sx={{ minWidth: 220 }}><InputLabel>Facility</InputLabel><Select value={facilityId} label="Facility" onChange={event => setFacilityId(event.target.value)}><MenuItem value="all">All facilities</MenuItem>{facilities.map(([id, name]) => <MenuItem key={id} value={id}>{name}</MenuItem>)}</Select></FormControl><FormControl sx={{ minWidth: 190 }}><InputLabel>Zone type</InputLabel><Select value={zoneType} label="Zone type" onChange={event => setZoneType(event.target.value)}><MenuItem value="all">All zones</MenuItem>{zoneTypes.map(type => <MenuItem key={type} value={type}>{type}</MenuItem>)}</Select></FormControl><Box sx={{ flex: 1 }} /><ToggleButtonGroup exclusive value={view} onChange={(_, value) => value && setView(value)} size="small" color="primary"><ToggleButton value="table">Table</ToggleButton><ToggleButton value="floor">Cards</ToggleButton></ToggleButtonGroup></Stack>

    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: 'minmax(0,2fr) minmax(300px,1fr)' }, gap: 2 }}>
      <Card><CardContent><Stack direction="row" justifyContent="space-between" alignItems="center"><Box><Typography variant="h6">Project capacity today</Typography><Typography variant="body2" color="text.secondary">Demand compared with active project allocations.</Typography></Box><Button endIcon={<ArrowForward />} onClick={() => navigate('/allocations')}>Manage</Button></Stack></CardContent>
        {!projectRows.length ? <EmptyState title="No active project allocations" description="Allocate seats to projects to start monitoring project demand." /> : <TableContainer><Table size="small"><TableHead><TableRow><TableCell>Project</TableCell><TableCell>Facility</TableCell><TableCell align="right">Allocated</TableCell><TableCell align="right">Booked</TableCell><TableCell align="right">Available</TableCell><TableCell sx={{ width: 150 }}>Usage</TableCell></TableRow></TableHead><TableBody>{projectRows.map(row => { const usage = row.seats ? Math.min(100, (row.booked + row.pending) / row.seats * 100) : 0; return <TableRow key={row.project.id}><TableCell><Typography fontWeight={700}>{row.project.code}</Typography><Typography variant="caption" color="text.secondary">{row.project.name}</Typography></TableCell><TableCell>{row.facility}</TableCell><TableCell align="right">{row.seats}</TableCell><TableCell align="right">{row.booked}{row.pending ? <Typography variant="caption" display="block" color="warning.main">+{row.pending} held</Typography> : null}</TableCell><TableCell align="right">{Math.max(0, row.seats - row.booked - row.pending)}</TableCell><TableCell><Stack direction="row" alignItems="center" gap={1}><LinearProgress variant="determinate" value={usage} color={usage >= 100 ? 'warning' : 'primary'} sx={{ flex: 1, height: 6, borderRadius: 4 }} /><Typography variant="caption">{Math.round(usage)}%</Typography></Stack></TableCell></TableRow>; })}</TableBody></Table></TableContainer>}
      </Card>
      <Stack spacing={2}>
        <Card><CardContent><Typography variant="h6">Tomorrow’s outlook</Typography><Typography variant="h3" sx={{ fontSize: 28, mt: 1, fontWeight: 700 }}>{tomorrowBookings.data?.confirmed ?? 0}</Typography><Typography variant="body2" color="text.secondary">Confirmed · {tomorrowBookings.data?.pending ?? 0} pending</Typography><LinearProgress variant="determinate" value={totals.bookable ? Math.min(100, (tomorrowBookings.data?.confirmed ?? 0) / totals.bookable * 100) : 0} sx={{ mt: 1.5, height: 7, borderRadius: 4 }} /><Typography variant="caption" color="text.secondary">{tomorrow} expected occupancy</Typography></CardContent></Card>
        <Card><CardContent><Typography variant="h6">Action items</Typography><Stack spacing={1.1} sx={{ mt: 1.4 }}>{alerts.length ? alerts.map(alert => <Alert key={alert} severity="warning" icon={false} sx={{ py: .35 }}>{alert}</Alert>) : <Alert severity="success" icon={false}>No capacity or booking alerts.</Alert>}</Stack></CardContent></Card>
      </Stack>
    </Box>

    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: 'minmax(0,2fr) minmax(300px,1fr)' }, gap: 2 }}>
      <Box><Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.2 }}><Box><Typography variant="h6">Capacity by zone</Typography><Typography variant="body2" color="text.secondary">Inspect inventory health and shared-seat capacity.</Typography></Box><Button startIcon={<FileDownloadOutlined />} onClick={() => navigate('/operations')}>Export</Button></Stack>
        {!rows.length ? <Card><EmptyState title="No capacity matches these filters" description="Change a filter or configure seats for this workplace." /></Card> : view === 'table' ? <Card><TableContainer><Table size="small"><TableHead><TableRow><TableCell>Block / floor</TableCell><TableCell>Zone</TableCell><TableCell>Type</TableCell><TableCell align="right">Total</TableCell><TableCell align="right">Bookable</TableCell><TableCell sx={{ width: 170 }}>Availability</TableCell></TableRow></TableHead><TableBody>{rows.map(row => { const pct = row.totalSeats ? row.bookableSeats / row.totalSeats * 100 : 0; return <TableRow key={row.zoneId} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/seats?floorId=${row.floorId}`)}><TableCell><Typography fontWeight={650}>{row.blockName}</Typography><Typography variant="caption" color="text.secondary">{row.floorName}</Typography></TableCell><TableCell><Typography fontWeight={650}>{row.zoneName}</Typography><Typography variant="caption" color="text.secondary">{row.facilityName}</Typography></TableCell><TableCell><Chip size="small" label={row.zoneType} /></TableCell><TableCell align="right">{row.totalSeats}</TableCell><TableCell align="right">{row.bookableSeats}</TableCell><TableCell><Stack direction="row" alignItems="center" gap={1}><LinearProgress variant="determinate" value={pct} sx={{ flex: 1, height: 6, borderRadius: 4 }} /><Typography variant="caption">{Math.round(pct)}%</Typography></Stack></TableCell></TableRow>; })}</TableBody></Table></TableContainer></Card> : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2,1fr)' }, gap: 2 }}>{rows.map(row => <Card key={row.zoneId} sx={{ cursor: 'pointer' }} onClick={() => navigate(`/seats?floorId=${row.floorId}`)}><CardContent><Typography variant="overline" color="primary.main">{row.zoneType}</Typography><Typography variant="h6">{row.zoneName}</Typography><Typography variant="body2" color="text.secondary">{row.blockName} · {row.floorName}</Typography><Stack direction="row" justifyContent="space-between" sx={{ mt: 2 }}><Typography>{row.bookableSeats} bookable</Typography><Typography fontWeight={700}>{row.totalSeats} total</Typography></Stack></CardContent></Card>)}</Box>}
      </Box>
      <Card><CardContent><Typography variant="h6">Recent booking activity</Typography><Typography variant="body2" color="text.secondary">Latest requests for the selected facilities.</Typography></CardContent>{!scopedRecent.length ? <EmptyState title="No recent activity" description="New booking requests will appear here." /> : <Stack spacing={0} divider={<Box sx={{ borderTop: '1px solid', borderColor: 'divider' }} />}>{scopedRecent.slice(0, 7).map(item => { const project = projects.find(value => value.id === item.projectId); return <Box key={item.bookingId} sx={{ px: 2, py: 1.3 }}><Stack direction="row" justifyContent="space-between" gap={1}><Box sx={{ minWidth: 0 }}><Typography fontWeight={700} noWrap>{item.employeeId}</Typography><Typography variant="caption" color="text.secondary">{project?.code ?? 'Project'} · {item.seatNumber ?? 'Seat pending'} · {item.slot.replace('_', ' ')}</Typography></Box><Chip size="small" color={item.status === 'CONFIRMED' ? 'success' : item.status === 'REJECTED' || item.status === 'FAILED' ? 'error' : 'default'} label={item.status} /></Stack></Box>; })}</Stack>}</Card>
    </Box>
  </Stack>;
}
