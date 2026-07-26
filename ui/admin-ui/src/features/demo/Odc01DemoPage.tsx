import {
  Add, ArrowBack, CalendarTodayOutlined, Check, ChevronRight, Close, FilterAltOutlined,
  KeyboardArrowDown, LocationOnOutlined, Remove, MyLocation, PeopleAltOutlined,
  Search, TuneOutlined, Wifi, WindowOutlined,
} from '@mui/icons-material';
import { Box, Button, Chip, Dialog, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import zone from '../../data/odc01.json';
import './odc01Demo.css';

type Status = 'available' | 'occupied' | 'held';
type Seat = {
  id: string;
  pod: string;
  status: Status;
  occupant?: string;
  team?: string;
  amenities: string[];
  x: number;
  y: number;
  side: 'left' | 'right';
};

const people = [
  ['Priya Nair', 'Platform'], ['Jon Marsh', 'Frontend'], ['Alina Kim', 'Data'],
  ['Sam Rivera', 'Infrastructure'], ['Wei Tan', 'Platform'], ['Noor Ahmed', 'Frontend'],
];
const dates = [
  { day: 'SUN', date: '26', label: 'Today' },
  { day: 'MON', date: '27', label: 'Tomorrow' },
  { day: 'TUE', date: '28', label: 'Tuesday' },
  { day: 'WED', date: '29', label: 'Wednesday' },
  { day: 'THU', date: '30', label: 'Thursday' },
];
const amenityLabel: Record<string, string> = {
  monitor: 'Dual monitor', dock: 'Universal dock', window: 'Near window', standing: 'Sit–stand desk',
};

function buildSeats(): Seat[] {
  const output: Seat[] = [];
  zone.pods.forEach((pod, podIndex) => {
    const [x, y] = pod.position;
    const [width, height] = pod.size;
    const centerX = x + width / 2;
    const tableWidth = podIndex === 0 ? width * .36 : width * .42;
    const startY = y + height * .09;
    const stepY = height * .82 / pod.rows;
    for (let row = 0; row < pod.rows; row += 1) {
      (['left', 'right'] as const).forEach((side, sideIndex) => {
        const number = pod.seatStart + row * 2 + sideIndex;
        const roll = (number * 17 + 7) % 11;
        const status: Status = roll < 5 ? 'available' : roll < 9 ? 'occupied' : 'held';
        const person = people[number % people.length];
        output.push({
          id: `ODC01-${String(number).padStart(2, '0')}`,
          pod: pod.label,
          status,
          occupant: status === 'available' ? undefined : person[0],
          team: status === 'available' ? undefined : person[1],
          amenities: number % 4 === 0 ? ['monitor', 'dock', 'standing'] : number % 3 === 0 ? ['monitor', 'window'] : ['monitor', 'dock'],
          x: centerX + (side === 'left' ? -tableWidth * .72 : tableWidth * .72),
          y: startY + stepY * (row + .5),
          side,
        });
      });
    }
  });
  return output;
}

const seats = buildSeats();

export function Odc01DemoPage() {
  const [selectedDate, setSelectedDate] = useState(0);
  const [selectedId, setSelectedId] = useState<string>();
  const [hoveredId, setHoveredId] = useState<string>();
  const [zoom, setZoom] = useState(1);
  const [confirmed, setConfirmed] = useState(false);
  const [showAvailable, setShowAvailable] = useState(false);
  const active = seats.find(seat => seat.id === (hoveredId ?? selectedId));
  const selected = seats.find(seat => seat.id === selectedId);
  const available = useMemo(() => seats.filter(seat => seat.status === 'available').length, []);

  return <Box className="odc-demo">
    <Box component="header" className="demo-header">
      <Stack direction="row" alignItems="center" gap={1.5}>
        <IconButton aria-label="Back" className="header-back"><ArrowBack /></IconButton>
        <Box className="product-mark"><span /><span /><span /></Box>
        <Typography className="product-name">Seat<span>Ops</span></Typography>
        <Box className="header-divider" />
        <Typography className="workspace-label">Employee workspace</Typography>
      </Stack>
      <Stack direction="row" alignItems="center" gap={1.5}>
        <Tooltip title="Search"><IconButton className="header-action"><Search /></IconButton></Tooltip>
        <Box className="user-avatar">KS</Box>
      </Stack>
    </Box>

    <Box className="demo-shell">
      <Box className="breadcrumb-row">
        <Stack direction="row" alignItems="center" gap={.6} className="breadcrumbs">
          <span>{zone.context.organization}</span><ChevronRight />
          <span>{zone.context.building}</span><ChevronRight />
          <span>{zone.context.floor}</span><ChevronRight />
          <strong>{zone.name}</strong>
        </Stack>
        <Chip icon={<PeopleAltOutlined />} label="3 teammates nearby" className="team-chip" />
      </Box>

      <Box className="title-row">
        <Box>
          <Typography component="h1">Choose your desk</Typography>
          <Typography>Pick an available seat in {zone.name}. Your selection is held for 5 minutes.</Typography>
        </Box>
        <Button variant="outlined" startIcon={<TuneOutlined />}>Preferences</Button>
      </Box>

      <Box className="date-strip">
        <Stack direction="row" alignItems="center" className="date-label" gap={1}>
          <CalendarTodayOutlined /><Box><strong>Booking date</strong><span>July 2026</span></Box>
        </Stack>
        <Box className="date-options">
          {dates.map((date, index) => <button key={date.date} className={selectedDate === index ? 'active' : ''} onClick={() => setSelectedDate(index)}>
            <span>{date.day}</span><strong>{date.date}</strong><small>{date.label}</small>
          </button>)}
        </Box>
        <IconButton className="date-more" aria-label="More dates"><KeyboardArrowDown /></IconButton>
      </Box>

      <Box className="availability-bar">
        <Stack direction="row" gap={2.4} alignItems="center">
          <span className="availability-count"><b>{available}</b> of {seats.length} desks available</span>
          <span className="status-key"><i className="available" />Available</span>
          <span className="status-key"><i className="selected" />Selected</span>
          <span className="status-key"><i className="held" />On hold</span>
          <span className="status-key"><i className="occupied" />Occupied</span>
        </Stack>
        <Button size="small" startIcon={<FilterAltOutlined />} variant={showAvailable ? 'contained' : 'text'} onClick={() => setShowAvailable(value => !value)}>
          {showAvailable ? 'Showing available' : 'Available only'}
        </Button>
      </Box>

      <Box className="workspace-grid">
        <Box className="map-card">
          <Box className="map-toolbar">
            <Stack direction="row" gap={1.1} alignItems="center">
              <Box className="zone-icon"><LocationOnOutlined /></Box>
              <Box><Typography className="zone-title">{zone.name}</Typography><Typography className="zone-subtitle">Engineering · Focus & collaboration</Typography></Box>
            </Stack>
            <Chip label="Mapped from floor plan" size="small" className="mapped-chip" />
          </Box>

          <Box className="map-viewport">
            <Box className="map-canvas" style={{ transform: `scale(${zoom})` }}>
              <div className="zone-boundary">
                <div className="zone-caption"><span>{zone.name}</span><small>{seats.length} DESKS</small></div>
                <div className="aisle-label">MAIN AISLE</div>
                <div className="north-wall-label">ODC 01 · NORTH WORK PODS</div>
                <div className="east-context">
                  <span>ACCESS TO CABIN</span><span>Z ROOM</span><span>Z ROOM</span><span>STORAGE</span>
                </div>
                {zone.entrances.map(entrance => <div key={entrance.id}
                  className={`entry entry-${entrance.edge} ${entrance.id}`}
                  style={{ top: `${entrance.position * 100}%` }}><span /></div>)}
                {zone.pods.map((pod, index) => {
                  const podSeats = seats.filter(seat => seat.pod === pod.label);
                  return <div key={pod.id} className={`desk-pod pod-${pod.label.toLowerCase()}`} style={{
                    left: `${pod.position[0] * 100}%`, top: `${pod.position[1] * 100}%`,
                    width: `${pod.size[0] * 100}%`, height: `${pod.size[1] * 100}%`,
                  }}>
                    <div className="pod-label">POD {pod.label}</div>
                    <div className="bench" style={{ left: index < 2 ? '29%' : '29%', width: index < 2 ? '42%' : '42%' }}>
                      {Array.from({ length: pod.rows }).map((_, row) => <div className="desk-divider" key={row} style={{ top: `${(row + 1) / pod.rows * 100}%` }} />)}
                      <div className="bench-spine" />
                    </div>
                    {podSeats.map(seat => {
                      const isSelected = selectedId === seat.id;
                      const isHidden = showAvailable && seat.status !== 'available' && !isSelected;
                      return <button key={seat.id} aria-label={`${seat.id}, ${seat.status}`}
                        className={`seat seat-${seat.side} ${seat.status} ${isSelected ? 'is-selected' : ''} ${isHidden ? 'is-hidden' : ''}`}
                        style={{ left: `${((seat.x - pod.position[0]) / pod.size[0]) * 100}%`, top: `${((seat.y - pod.position[1]) / pod.size[1]) * 100}%` }}
                        disabled={seat.status !== 'available'} onMouseEnter={() => setHoveredId(seat.id)} onMouseLeave={() => setHoveredId(undefined)}
                        onFocus={() => setHoveredId(seat.id)} onBlur={() => setHoveredId(undefined)} onClick={() => setSelectedId(seat.id)}>
                        <span className="chair-back" /><span className="chair-seat" />
                        <small>{seat.id.slice(-2)}</small>
                      </button>;
                    })}
                  </div>;
                })}
                <div className="planter"><span /><span /><span /><span /><span /><span /><span /><span /></div>
                <div className="collab-area">
                  <span className="collab-title">ZOOM</span>
                  <div className="zoom-console"><span /></div>
                  {[0, 1, 2, 3, 4].map(item => <span key={item} className={`collab-chair chair-${item}`}><i /></span>)}
                  <small>5-SEAT HUDDLE</small>
                </div>
                <div className="reference-column column-north" />
                <div className="reference-column column-south" />
                <div className="wall-note note-west">TO ODC 02</div>
                <div className="wall-note note-east">ROOM CORRIDOR</div>
              </div>
            </Box>
            <div className="compass"><MyLocation /></div>
            <div className="zoom-controls">
              <button aria-label="Zoom in" onClick={() => setZoom(value => Math.min(1.3, +(value + .1).toFixed(1)))}><Add /></button>
              <span>{Math.round(zoom * 100)}%</span>
              <button aria-label="Zoom out" onClick={() => setZoom(value => Math.max(.8, +(value - .1).toFixed(1)))}><Remove /></button>
            </div>
          </Box>
        </Box>

        <Box className={`details-card ${active ? 'has-seat' : ''}`}>
          {!active ? <Box className="empty-detail">
            <Box className="empty-chair"><span /><span /></Box>
            <Typography component="h2">Select a desk</Typography>
            <Typography>Choose an available seat on the map to see its details.</Typography>
            <div className="tip"><strong>TIP</strong><span>Green seats are ready to book</span></div>
          </Box> : <>
            <Box className="detail-heading">
              <Box><Typography className="eyebrow">DESK</Typography><Typography component="h2">{active.id}</Typography></Box>
              <span className={`detail-status ${active.status}`}>{active.status === 'available' ? 'Available' : active.status === 'held' ? 'On hold' : 'Occupied'}</span>
            </Box>
            <Box className="detail-location"><LocationOnOutlined /><span><b>{zone.name} · Pod {active.pod}</b><small>{zone.context.floor}, {zone.context.building}</small></span></Box>
            {active.status !== 'available' && <Box className="occupant"><div>{active.occupant?.split(' ').map(part => part[0]).join('')}</div><span><small>RESERVED BY</small><b>{active.occupant}</b><em>{active.team} team</em></span></Box>}
            <Box className="detail-section"><Typography>AMENITIES</Typography>
              {active.amenities.map(item => <div key={item}>{item === 'window' ? <WindowOutlined /> : item === 'dock' ? <Wifi /> : <span className="amenity-screen" />}<span>{amenityLabel[item]}</span><Check /></div>)}
            </Box>
            <Box className="detail-section"><Typography>BOOKING</Typography>
              <div className="booking-date"><CalendarTodayOutlined /><span><b>{dates[selectedDate].label}, July {dates[selectedDate].date}</b><small>Full day · 9:00 AM–6:00 PM</small></span></div>
            </Box>
            {active.status === 'available' && <Button fullWidth variant="contained" size="large" onClick={() => { setSelectedId(active.id); setConfirmed(true); }}>Reserve {active.id}</Button>}
            {active.status !== 'available' && <Typography className="unavailable-note">This desk is not available for the selected date.</Typography>}
          </>}
        </Box>
      </Box>
    </Box>

    <Dialog open={confirmed} onClose={() => setConfirmed(false)} PaperProps={{ className: 'confirm-dialog' }}>
      <IconButton className="dialog-close" onClick={() => setConfirmed(false)}><Close /></IconButton>
      <div className="confirm-check"><Check /></div>
      <Typography component="h2">Desk reserved</Typography>
      <Typography>Your workspace is ready. We’ll hold it for you until 10:00 AM.</Typography>
      <div className="confirm-summary"><span><small>DESK</small><b>{selected?.id}</b></span><span><small>DATE</small><b>Jul {dates[selectedDate].date}</b></span><span><small>LOCATION</small><b>{zone.name}</b></span></div>
      <Button variant="contained" fullWidth onClick={() => setConfirmed(false)}>Done</Button>
    </Dialog>
  </Box>;
}
