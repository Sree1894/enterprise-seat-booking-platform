import { Add, BlockOutlined, Business, ChairAlt, DeleteOutline, Domain, EditOutlined, Layers, LocationOn, Map, PowerSettingsNew } from '@mui/icons-material';
import { Alert, Box, Breadcrumbs, Button, Card, CardContent, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, IconButton, InputLabel, Link, MenuItem, Select, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { errorMessage } from '../../api/client';
import { EmptyState, ErrorState, LoadingState, StatusChip } from '../../components/StateViews';
import type { Resource, Seat } from '../../types/api';
import { useGlobalLocation } from '../../context/LocationContext';

type Level = 'organizations' | 'locations' | 'facilities' | 'blocks' | 'floors' | 'zones';
type TrailItem = { level: Level; id: string; name: string };
const nextLevel: Record<Level, Level> = { organizations: 'locations', locations: 'facilities', facilities: 'blocks', blocks: 'floors', floors: 'zones', zones: 'zones' };
const icons: Record<Level, React.ReactNode> = { organizations: <Business />, locations: <LocationOn />, facilities: <Domain />, blocks: <Map />, floors: <Layers />, zones: <Map /> };
const singular: Record<Level, string> = { organizations: 'organization', locations: 'location', facilities: 'facility', blocks: 'block', floors: 'floor', zones: 'zone' };
const blank = { code: '', name: '', city: '', state: '', countryCode: 'IN', timezone: 'Asia/Kolkata', type: 'OWNED', providerName: '', validFrom: '', validTo: '', floorNumber: '0', displayOrder: '0', buildingName: '' };

export function WorkplacesPage() {
  const globalLocation = useGlobalLocation(); const initializedLocation = useRef('');
  const qc = useQueryClient(); const [trail, setTrail] = useState<TrailItem[]>([]); const current = trail.at(-1); const level: Level = current ? nextLevel[current.level] : 'organizations';
  const [editor, setEditor] = useState<{ mode: 'create' | 'edit'; item?: Resource }>(); const [form, setForm] = useState(blank); const [remove, setRemove] = useState<Resource>(); const [seatZone, setSeatZone] = useState<Resource>();
  const [seatForm, setSeatForm] = useState({ codePrefix: '', startNumber: '1', endNumber: '10', seatType: 'DESK' }); const [preview, setPreview] = useState<Seat[]>([]);
  const findParent = (wanted: Level) => trail.find(t => t.level === wanted)?.id;
  useEffect(() => {
    const selected = globalLocation.selected;
    if (globalLocation.selectedId === 'all' && initializedLocation.current !== 'all') {
      initializedLocation.current = 'all'; setTrail([]); setEditor(undefined); setSeatZone(undefined); setRemove(undefined); return;
    }
    if (selected && initializedLocation.current !== selected.id) {
      initializedLocation.current = selected.id;
      setTrail([{ level: 'organizations', id: selected.organizationId, name: selected.organizationName }, { level: 'locations', id: selected.id, name: selected.name }]);
      setEditor(undefined); setSeatZone(undefined); setRemove(undefined);
    }
  }, [globalLocation.selected]);
  const query = useQuery({ queryKey: ['hierarchy', level, current?.id], queryFn: async () => {
    if (!current) return (await adminApi.organizations()).content.map(o => ({ ...o, attributes: {}, type: 'ORGANIZATION' })) as Resource[];
    if (level === 'locations') return (await adminApi.locations(current.id)).content;
    if (level === 'facilities') return (await adminApi.facilities(current.id)).content;
    if (level === 'blocks') return adminApi.blocks(current.id); if (level === 'floors') return adminApi.floors(current.id); return adminApi.zones(current.id);
  } });
  const seatNumberAvailability = useQuery({
    queryKey: ['seat-number-availability', findParent('facilities'), seatZone?.id],
    queryFn: () => adminApi.seatNumberAvailability(findParent('facilities')!, 10),
    enabled: !!seatZone && !!findParent('facilities'),
    staleTime: 10_000,
  });
  useEffect(() => {
    if (!seatZone || !seatNumberAvailability.data) return;
    setSeatForm(previous => ({
      ...previous,
      startNumber: String(seatNumberAvailability.data.suggestedStart),
      endNumber: String(seatNumberAvailability.data.suggestedEnd),
    }));
    setPreview([]);
    previewSeats.reset();
    generateSeats.reset();
  }, [seatZone?.id, seatNumberAvailability.data]);
  const refresh = () => { qc.invalidateQueries({ queryKey: ['hierarchy'] }); qc.invalidateQueries({ queryKey: ['capacity'] }); qc.invalidateQueries({ queryKey: ['global-locations'] }); };
  const save = useMutation({ mutationFn: async () => {
    if (editor?.mode === 'edit' && editor.item) {
      const body = level === 'locations' ? { name: form.name, city: form.city, state: form.state, countryCode: form.countryCode, timezone: form.timezone } : level === 'facilities' ? { name: form.name, type: form.type, providerName: form.providerName, timezone: form.timezone, validFrom: form.validFrom || null, validTo: form.validTo || null } : level === 'blocks' ? { name: form.name, buildingName: form.buildingName } : level === 'floors' ? { name: form.name, floorNumber: Number(form.floorNumber), displayOrder: Number(form.displayOrder) } : { name: form.name, type: form.type };
      return adminApi.updateResource(level, editor.item, body);
    }
    if (!current) throw new Error('Organizations are managed from the Organizations page.');
    if (level === 'locations') return adminApi.createLocation(current.id, { code: form.code, name: form.name, city: form.city, state: form.state, countryCode: form.countryCode, timezone: form.timezone });
    if (level === 'facilities') return adminApi.createFacility(current.id, { organizationId: findParent('organizations'), code: form.code, name: form.name, type: form.type, providerName: form.providerName, timezone: form.timezone, validFrom: form.validFrom || null, validTo: form.validTo || null });
    if (level === 'blocks') return adminApi.createBlock(current.id, { code: form.code, name: form.name, buildingName: form.buildingName });
    if (level === 'floors') return adminApi.createFloor(current.id, { facilityId: findParent('facilities'), code: form.code, name: form.name, floorNumber: Number(form.floorNumber), displayOrder: Number(form.displayOrder) });
    return adminApi.createZone(current.id, { code: form.code, name: form.name, type: form.type });
  }, onSuccess: () => { refresh(); setEditor(undefined); setForm(blank); } });
  const softDelete = useMutation({ mutationFn: (item: Resource) => adminApi.deactivateResource(level, item), onSuccess: () => { refresh(); setRemove(undefined); } });
  const lifecycle = useMutation({ mutationFn: ({ item, action }: { item: Resource; action: 'activate' | 'deactivate' }) => adminApi.changeResourceStatus(level, item, action), onSuccess: refresh });
  const seatBody = () => ({ organizationId: findParent('organizations'), facilityId: findParent('facilities'), floorId: current?.id, zoneId: seatZone?.id, codePrefix: seatForm.codePrefix, startNumber: Number(seatForm.startNumber), endNumber: Number(seatForm.endNumber), seatType: seatForm.seatType });
  const previewSeats = useMutation({ mutationFn: () => adminApi.previewSeats(current!.id, seatBody()), onSuccess: setPreview });
  const generateSeats = useMutation({ mutationFn: () => adminApi.generateSeats(current!.id, seatBody()), onSuccess: () => { refresh(); setSeatZone(undefined); setPreview([]); } });
  const openCreate = () => { setForm({ ...blank, type: level === 'zones' ? 'GENERAL' : 'OWNED' }); setEditor({ mode: 'create' }); };
  const openChildCreate = (item: Resource) => {
    const child = nextLevel[level];
    setTrail([...trail, { level, id: item.id, name: item.name }]);
    setForm({ ...blank, type: child === 'zones' ? 'GENERAL' : 'OWNED' });
    setEditor({ mode: 'create' });
  };
  const openEdit = (item: Resource) => { setForm({ ...blank, name: item.name, city: String(item.attributes.city ?? ''), state: String(item.attributes.state ?? ''), countryCode: String(item.attributes.countryCode ?? 'IN'), timezone: String(item.attributes.timezone ?? 'Asia/Kolkata'), type: item.type ?? 'GENERAL', providerName: String(item.attributes.providerName ?? ''), validFrom: String(item.attributes.validFrom ?? ''), validTo: String(item.attributes.validTo ?? ''), buildingName: String(item.attributes.buildingName ?? ''), floorNumber: String(item.attributes.floorNumber ?? '0'), displayOrder: String(item.attributes.displayOrder ?? '0') }); setEditor({ mode: 'edit', item }); };
  const openSeatGenerator = (item: Resource) => {
    setSeatZone(item);
    setSeatForm({ codePrefix: `${item.code}-`, startNumber: '', endNumber: '', seatType: 'DESK' });
    setPreview([]); previewSeats.reset(); generateSeats.reset();
  };
  const allError = save.error || softDelete.error || lifecycle.error;
  const closeSeatDialog = () => { setSeatZone(undefined); setPreview([]); previewSeats.reset(); generateSeats.reset(); };
  return <Stack spacing={3}>
    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={2}><Box><Typography variant="body2" color="text.secondary">{globalLocation.selected ? `${globalLocation.selected.organizationName} / ${globalLocation.selected.name}` : 'All organizations / All locations'}</Typography><Typography variant="h4" sx={{ mt: .6 }}>Workplace hierarchy</Typography></Box>{level !== 'organizations' && <Button variant="contained" startIcon={<Add />} onClick={openCreate}>Add {singular[level]}</Button>}</Stack>
    <Breadcrumbs><Link component="button" underline="hover" onClick={() => setTrail([])}>Organizations</Link>{trail.map((t, i) => <Link key={t.id} component="button" underline="hover" color={i === trail.length - 1 ? 'text.primary' : 'inherit'} onClick={() => setTrail(trail.slice(0, i + 1))}>{t.name}</Link>)}</Breadcrumbs>
    {allError && <Alert severity="error">{errorMessage(allError)}</Alert>}
    <Stack direction="row" alignItems="center" justifyContent="space-between"><Typography variant="h6" sx={{ textTransform: 'capitalize' }}>{level}</Typography><Typography variant="body2" color="text.secondary">{query.data?.length ?? 0} configured</Typography></Stack>
    {query.isLoading ? <LoadingState /> : query.isError ? <ErrorState message={errorMessage(query.error)} retry={() => query.refetch()} /> : !query.data?.length ? <Card><EmptyState title={`No ${level} configured`} description={`Use Add ${singular[level]} to continue building the workplace hierarchy.`} /></Card> : <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,1fr)', xl: 'repeat(3,1fr)' }, gap: 2 }}>{query.data.filter(item => item.status !== 'DELETED').map(item => <Card key={item.id}><CardContent><Stack direction="row" justifyContent="space-between"><Box sx={{ color: 'primary.main' }}>{icons[level]}</Box><Stack direction="row" alignItems="center"><StatusChip status={item.status} />{level !== 'organizations' && <><Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(item)}><EditOutlined fontSize="small" /></IconButton></Tooltip>{item.status === 'ACTIVE' ? <Tooltip title="Deactivate"><IconButton size="small" color="warning" onClick={() => lifecycle.mutate({ item, action: 'deactivate' })}><BlockOutlined fontSize="small" /></IconButton></Tooltip> : <Tooltip title="Activate"><IconButton size="small" color="success" onClick={() => lifecycle.mutate({ item, action: 'activate' })}><PowerSettingsNew fontSize="small" /></IconButton></Tooltip>}<Tooltip title="Delete"><IconButton size="small" color="error" onClick={() => setRemove(item)}><DeleteOutline fontSize="small" /></IconButton></Tooltip></> }</Stack></Stack><Typography variant="h6" sx={{ mt: 2 }}>{item.name}</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>{item.code} · {item.type}</Typography>{level === 'zones' ? <Button sx={{ mt: 2 }} fullWidth variant="outlined" disabled={item.status !== 'ACTIVE'} startIcon={<ChairAlt />} onClick={() => openSeatGenerator(item)}>Generate seats</Button> : <Stack direction="row" gap={1} sx={{ mt: 2 }}><Button fullWidth variant="outlined" onClick={() => setTrail([...trail, { level, id: item.id, name: item.name }])}>View {nextLevel[level]}</Button><Button fullWidth variant="contained" disabled={item.status !== 'ACTIVE'} startIcon={<Add />} onClick={() => openChildCreate(item)}>Add {singular[nextLevel[level]]}</Button></Stack>}</CardContent></Card>)}</Box>}

    <Dialog open={!!editor} onClose={() => !save.isPending && setEditor(undefined)} fullWidth maxWidth="sm"><form onSubmit={e => { e.preventDefault(); save.mutate(); }}><DialogTitle>{editor?.mode === 'edit' ? 'Edit' : 'Add'} {singular[level]}</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}>{editor?.mode === 'create' && <TextField required label="Code" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} />}<TextField required label="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />{level === 'locations' && <><TextField required label="City" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} /><TextField label="State" value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} /><TextField required label="Country code" inputProps={{ maxLength: 2 }} value={form.countryCode} onChange={e => setForm({ ...form, countryCode: e.target.value.toUpperCase() })} /></>}{['locations','facilities'].includes(level) && <TextField required label="Timezone" value={form.timezone} onChange={e => setForm({ ...form, timezone: e.target.value })} />}{level === 'facilities' && <><FormControl><InputLabel>Facility type</InputLabel><Select label="Facility type" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>{['OWNED','LEASED','COWORKING','TEMPORARY'].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}</Select></FormControl><TextField label="Provider name" value={form.providerName} onChange={e => setForm({ ...form, providerName: e.target.value })} /></>}{level === 'blocks' && <TextField label="Building name" value={form.buildingName} onChange={e => setForm({ ...form, buildingName: e.target.value })} />}{level === 'floors' && <Stack direction="row" gap={2}><TextField fullWidth type="number" label="Floor number" value={form.floorNumber} onChange={e => setForm({ ...form, floorNumber: e.target.value })} /><TextField fullWidth type="number" label="Display order" value={form.displayOrder} onChange={e => setForm({ ...form, displayOrder: e.target.value })} /></Stack>}{level === 'zones' && <FormControl><InputLabel>Zone type</InputLabel><Select label="Zone type" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>{['GENERAL','QUIET','COLLABORATION','SECURE','ACCESSIBLE','ODC','OTHER'].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}</Select></FormControl>}</Stack></DialogContent><DialogActions><Button onClick={() => setEditor(undefined)}>Cancel</Button><Button type="submit" variant="contained" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save'}</Button></DialogActions></form></Dialog>

    <Dialog open={!!remove} onClose={() => setRemove(undefined)}><DialogTitle>Delete {singular[level]}?</DialogTitle><DialogContent><Typography><b>{remove?.name}</b> will disappear from normal UI lists. Its database record and historical references will be retained with status <b>DELETED</b> for audit purposes.</Typography></DialogContent><DialogActions><Button onClick={() => setRemove(undefined)}>Cancel</Button><Button color="error" variant="contained" disabled={softDelete.isPending} onClick={() => remove && softDelete.mutate(remove)}>Delete</Button></DialogActions></Dialog>

    <Dialog open={!!seatZone} onClose={closeSeatDialog} fullWidth maxWidth="sm"><DialogTitle>Generate seats · {seatZone?.name}</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}>{seatNumberAvailability.isLoading && <Alert severity="info">Checking seat numbers already used in this facility…</Alert>}{seatNumberAvailability.isError && <Alert severity="warning">Could not load available seat numbers. You can still enter a range and use Preview to validate it.</Alert>}{seatNumberAvailability.data && <Alert severity="info"><Typography variant="body2" fontWeight={700}>Suggested free block: {seatNumberAvailability.data.suggestedStart}–{seatNumberAvailability.data.suggestedEnd}</Typography><Typography variant="caption" display="block">Used numbers: {seatNumberAvailability.data.occupiedRanges.length ? seatNumberAvailability.data.occupiedRanges.join(', ') : 'None'}</Typography><Typography variant="caption" display="block">Available ranges: {seatNumberAvailability.data.availableGaps.join(', ')}</Typography></Alert>}{(previewSeats.isError || generateSeats.isError) && <Alert severity="error">{errorMessage(previewSeats.error || generateSeats.error)}{seatNumberAvailability.data ? ` Try the suggested range ${seatNumberAvailability.data.suggestedStart}–${seatNumberAvailability.data.suggestedEnd}.` : ''}</Alert>}<TextField required label="Seat-code prefix" value={seatForm.codePrefix} onChange={e => { setSeatForm({ ...seatForm, codePrefix: e.target.value }); setPreview([]); previewSeats.reset(); generateSeats.reset(); }} /><Stack direction="row" gap={2}><TextField required fullWidth type="number" label="Start number" helperText="Unique within the facility" value={seatForm.startNumber} onChange={e => { setSeatForm({ ...seatForm, startNumber: e.target.value }); setPreview([]); previewSeats.reset(); generateSeats.reset(); }} /><TextField required fullWidth type="number" label="End number" helperText="Preview checks the complete range" value={seatForm.endNumber} onChange={e => { setSeatForm({ ...seatForm, endNumber: e.target.value }); setPreview([]); previewSeats.reset(); generateSeats.reset(); }} /></Stack><FormControl><InputLabel>Seat type</InputLabel><Select label="Seat type" value={seatForm.seatType} onChange={e => { setSeatForm({ ...seatForm, seatType: e.target.value }); generateSeats.reset(); }}>{['DESK','CABIN','HOT_DESK','ACCESSIBLE','OTHER'].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}</Select></FormControl>{preview.length > 0 && <Alert severity="success">Validated {preview.length} seats: {preview[0].seatCode} to {preview.at(-1)?.seatCode}. No conflicts found.</Alert>}</Stack></DialogContent><DialogActions><Button onClick={closeSeatDialog}>Cancel</Button>{!preview.length ? <Button variant="outlined" disabled={previewSeats.isPending || !seatForm.startNumber || !seatForm.endNumber} onClick={() => previewSeats.mutate()}>{previewSeats.isPending ? 'Checking…' : 'Preview'}</Button> : <Button variant="contained" disabled={generateSeats.isPending} onClick={() => generateSeats.mutate()}>{generateSeats.isPending ? 'Generating…' : `Generate ${preview.length} seats`}</Button>}</DialogActions></Dialog>
  </Stack>;
}
