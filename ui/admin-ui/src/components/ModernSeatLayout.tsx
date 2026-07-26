import { CalendarTodayOutlined, ChairAlt, CheckCircle, LocationOnOutlined, Monitor, Power, Window } from '@mui/icons-material';
import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { BookingSeat } from '../api/bookingApi';
import zoneGeometry from '../data/odc01.json';
import './modernSeatLayout.css';

type MappedSeat = BookingSeat & {
  mapX: number;
  mapY: number;
  side: 'left' | 'right' | 'top' | 'bottom';
  pod: string;
};

export type ZoneGeometry = typeof zoneGeometry;

function normalizeGeometry(input: ZoneGeometry): ZoneGeometry {
  const factor = input.pods.some(pod => pod.position.some(value => value > 1)) ? .01 : 1;
  if (factor === 1) return input;
  return {
    ...input,
    boundary: { ...input.boundary, points: input.boundary.points.map(point => point.map(value => value * factor)) },
    entrances: input.entrances.map(entry => ({ ...entry, position: entry.position * factor })),
    features: input.features.map(feature => ({ ...feature, position: feature.position.map(value => value * factor), size: feature.size.map(value => value * factor) })),
    pods: input.pods.map(pod => ({ ...pod, position: pod.position.map(value => value * factor), size: pod.size.map(value => value * factor) })),
  };
}

function mapSeats(seats: BookingSeat[], geometry: ZoneGeometry): MappedSeat[] {
  const ordered = [...seats].sort((a, b) => a.seatCode.localeCompare(b.seatCode, undefined, { numeric: true }));
  if (ordered.every(seat => seat.x != null && seat.y != null && seat.podCode)) {
    return ordered.map(seat => ({
      ...seat,
      mapX: Number(seat.x) > 1 ? Number(seat.x) / 100 : Number(seat.x),
      mapY: Number(seat.y) > 1 ? Number(seat.y) / 100 : Number(seat.y),
      side: seat.facing?.toUpperCase() === 'RIGHT' ? 'right'
        : seat.facing?.toUpperCase() === 'TOP' ? 'top'
        : seat.facing?.toUpperCase() === 'BOTTOM' ? 'bottom' : 'left',
      pod: seat.podCode!,
    }));
  }
  const positions: Array<Pick<MappedSeat, 'mapX' | 'mapY' | 'side' | 'pod'>> = [];
  geometry.pods.forEach(pod => {
    const [x, y] = pod.position;
    const [width, height] = pod.size;
    const horizontal = pod.orientation === 'horizontal';
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    const startY = y + height * .09;
    const startX = x + width * .09;
    const stepY = height * .82 / pod.rows;
    const stepX = width * .82 / pod.rows;
    for (let row = 0; row < pod.rows; row += 1) {
      const configuredSides = (pod as typeof pod & { seatSides?: Array<'left' | 'right' | 'top' | 'bottom'> }).seatSides;
      const sides = configuredSides ?? (horizontal ? (['top', 'bottom'] as const) : (['left', 'right'] as const));
      sides.forEach(side => positions.push({
        mapX: horizontal ? startX + stepX * (row + .5) : centerX + (side === 'left' ? -width * .15 : width * .15),
        mapY: horizontal ? centerY + (side === 'top' ? -height * .2 : height * .2) : startY + stepY * (row + .5),
        side,
        pod: pod.label,
      }));
    }
  });
  return ordered.slice(0, positions.length).map((seat, index) => ({ ...seat, ...positions[index] }));
}

export function ModernSeatLayout({ seats, selectedId, onSelect, onReserve, bookingDate, bookingSlot, reserveDisabled, reservePending, viewControls, geometry }: {
  seats: BookingSeat[];
  selectedId: string;
  onSelect: (id: string) => void;
  onReserve?: () => void;
  bookingDate?: string;
  bookingSlot?: string;
  reserveDisabled?: boolean;
  reservePending?: boolean;
  viewControls?: ReactNode;
  geometry?: ZoneGeometry;
}) {
  const [availableOnly, setAvailableOnly] = useState(false);
  const activeGeometry = useMemo(() => normalizeGeometry(geometry ?? zoneGeometry), [geometry]);
  const mappedSeats = useMemo(() => mapSeats(seats, activeGeometry), [activeGeometry, seats]);
  const selected = mappedSeats.find(seat => seat.id === selectedId);
  const selectableCount = mappedSeats.filter(seat => seat.selectable).length;

  return <Box className="employee-zone-plan">
    <Box className="ez-legend">
      <Stack direction="row" gap={{ xs: 1.2, sm: 2.4 }} alignItems="center" sx={{ overflowX: 'auto' }}>
        <Typography className="ez-count"><b>{selectableCount}</b> of {mappedSeats.length} desks available</Typography>
        <span><i className="available" />Available</span>
        <span><i className="selected" />Selected</span>
        <span><i className="held" />On hold</span>
        <span><i className="booked" />Occupied</span>
      </Stack>
      <Box className="ez-toolbar-actions">
        <Button size="small" variant={availableOnly ? 'contained' : 'text'} onClick={() => setAvailableOnly(value => !value)}>
          {availableOnly ? 'Showing available' : 'Available only'}
        </Button>
        {viewControls}
      </Box>
    </Box>

    <Box className="ez-grid">
      <Box className="ez-map-card">
        <Box className="ez-map-heading">
          <Box><Typography component="h3">{activeGeometry.name}</Typography><Typography>Project work zone · Focus and collaboration</Typography></Box>
          <Chip size="small" label={`${mappedSeats.length} mapped desks`} />
        </Box>
        <Box className="ez-viewport">
          <Box className={`ez-floor ez-floor-${activeGeometry.id}`}>
            <span className="ez-north-label">{activeGeometry.id === 'odc-01' ? 'NORTH WORK PODS' : 'MAPPED WORK ZONE'}</span>
            {activeGeometry.id !== 'zone-1' && <span className="ez-zone-name">{activeGeometry.name}<small>PROJECT ZONE</small></span>}
            <span className="ez-aisle">MAIN AISLE</span>
            {activeGeometry.id === 'odc-01' && <div className="ez-context">
              <span>CABIN</span><span>Z ROOM</span><span>Z ROOM</span><span>STORAGE</span>
            </div>}
            {activeGeometry.entrances.map(entry => <div key={entry.id} className={`ez-door ez-door-${entry.edge}`} style={{ top: `${entry.position * 100}%` }}><i /></div>)}
            {activeGeometry.pods.map(pod => <div key={pod.id} className={`ez-pod ez-pod-${pod.orientation}`} style={{
              left: `${pod.position[0] * 100}%`, top: `${pod.position[1] * 100}%`,
              width: `${pod.size[0] * 100}%`, height: `${pod.size[1] * 100}%`,
            }}>
              {activeGeometry.id !== 'zone-1' && <span className="ez-pod-label">POD {pod.label}</span>}
              <div className={`ez-bench ez-bench-${pod.orientation}`}>
                <div className="ez-bench-spine" />
                {Array.from({ length: pod.rows }).map((_, row) => <i key={row} style={pod.orientation === 'horizontal'
                  ? { left: `${(row + 1) / pod.rows * 100}%` }
                  : { top: `${(row + 1) / pod.rows * 100}%` }} />)}
              </div>
            </div>)}

            {mappedSeats.map(seat => {
              const status = seat.id === selectedId ? 'is-selected' : seat.availabilityStatus?.toLowerCase() ?? 'booked';
              const hidden = availableOnly && !seat.selectable && seat.id !== selectedId;
              return <button key={seat.id} type="button" aria-label={`${seat.seatCode}, ${seat.availabilityStatus}`}
                disabled={!seat.selectable} onClick={() => seat.selectable && onSelect(seat.id)}
                className={`ez-seat ez-seat-${seat.side} ${status} ${hidden ? 'is-hidden' : ''}`}
                style={{ left: `${seat.mapX * 100}%`, top: `${seat.mapY * 100}%` }}>
                <i className="ez-chair-back" /><i className="ez-chair-base" /><small>{seat.seatCode.replace(/\D/g, '').slice(-2) || seat.seatCode.slice(-2)}</small>
              </button>;
            })}

            {activeGeometry.features.map(feature => {
              const style = { left: `${feature.position[0] * 100}%`, top: `${feature.position[1] * 100}%`, width: `${feature.size[0] * 100}%`, height: `${feature.size[1] * 100}%` };
              if (feature.type === 'planter') return <div key={feature.id} className={`ez-feature-planter ${feature.size[1] > feature.size[0] ? 'vertical' : 'horizontal'}`} style={style}>{Array.from({ length: 8 }).map((_, index) => <i key={index} />)}</div>;
              if (feature.type === 'column') return <div key={feature.id} className="ez-column" style={style} />;
              return <div key={feature.id} className={`ez-feature-room ez-feature-${feature.type}`} style={style}>
                <b>{feature.label}</b>{feature.type === 'collaboration' || feature.type === 'discussion-room' ? <><div className="ez-console" />{Array.from({ length: 5 }).map((_, index) => <i key={index} className={`ez-collab-seat seat-${index}`} />)}</> : null}
              </div>;
            })}
            {activeGeometry.id === 'odc-01' && <span className="ez-west-context">TO ODC 02</span>}
          </Box>
        </Box>
      </Box>

      <Box className={`ez-detail ${selected ? 'has-selection' : ''}`}>
        {!selected ? <Box className="ez-empty">
          <Box><ChairAlt /></Box>
          <Typography component="h3">Select a desk</Typography>
          <Typography>Choose a green seat on the floor plan to view its details.</Typography>
          <span><b>TIP</b> Green desks are available to reserve</span>
        </Box> : <>
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
            <Box><Typography className="ez-eyebrow">SELECTED DESK</Typography><Typography component="h3">{selected.seatCode}</Typography></Box>
            <Chip size="small" color="success" label="Available" />
          </Stack>
          <Box className="ez-location"><LocationOnOutlined /><span><b>{selected.zoneName} · Pod {selected.pod}</b><small>{selected.floorName}, {selected.blockName}</small></span></Box>
          <Box className="ez-section"><Typography>WORKSPACE FEATURES</Typography>
            <div><Monitor /><span>Dual monitor setup</span><CheckCircle /></div>
            <div><Power /><span>Universal docking station</span><CheckCircle /></div>
            <div><Window /><span>Project work zone</span><CheckCircle /></div>
          </Box>
          <Box className="ez-section"><Typography>BOOKING STATUS</Typography>
            <div className="ez-ready"><CheckCircle /><span><b>Ready to reserve</b><small>This desk will be held while you confirm.</small></span></div>
          </Box>
          <Box className="ez-section"><Typography>YOUR BOOKING</Typography>
            <div className="ez-booking-summary"><CalendarTodayOutlined /><span><b>{bookingDate ?? 'Selected date'}</b><small>{(bookingSlot ?? 'FULL_DAY').replace('_', ' ').toLowerCase().replace(/\b\w/g, value => value.toUpperCase())}</small></span></div>
          </Box>
          <Button fullWidth variant="contained" size="large" disabled={reserveDisabled || reservePending} onClick={onReserve}>
            {reservePending ? 'Reserving…' : reserveDisabled ? 'Preview only' : `Reserve ${selected.seatCode}`}
          </Button>
          <Button fullWidth variant="text" onClick={() => onSelect('')}>Choose another desk</Button>
        </>}
      </Box>
    </Box>
  </Box>;
}
