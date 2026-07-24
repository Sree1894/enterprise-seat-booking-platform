import axios from 'axios';

export interface BookingSeat {
  id: string; seatNumber: string; seatCode: string; facilityId: string; facilityName: string;
  blockName: string; floorName: string; zoneName: string; projectCode: string; projectName: string;
  availabilityStatus?: 'AVAILABLE' | 'BOOKED' | 'HELD'; selectable?: boolean;
  x?: number; y?: number; mapAssetUri?: string;
}

export interface EmployeeBooking {
  bookingId: string; employeeId: string; projectId: string; siteId: string;
  status: 'RECEIVED' | 'PROCESSING' | 'CONFIRMED' | 'REJECTED' | 'FAILED' | 'CANCELLED' | 'EXPIRED';
  preferredSeatId?: string; seatId?: string; seatNumber?: string; bookingDate: string; slot: string;
  rejectionReason?: string; submittedAt: string; processedAt?: string; holdExpiresAt?: string; version: number;
}

const client = axios.create({
  baseURL: import.meta.env.VITE_BOOKING_API_BASE_URL ?? '/booking-api/v1',
  timeout: 12_000,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

export const bookingApi = {
  availableSeats: async (params: { employeeId: string; projectId: string; date: string; slot: string }) =>
    (await client.get<BookingSeat[]>('/bookings/available-seats', { params })).data,
  floorSeats: async (params: { employeeId: string; projectId: string; date: string; slot: string }) =>
    (await client.get<BookingSeat[]>('/bookings/floor-seats', { params })).data,
  employeeBookings: async (employeeId: string) =>
    (await client.get<EmployeeBooking[]>('/bookings', { params: { employeeId } })).data,
  create: async (body: Record<string, unknown>) =>
    (await client.post('/bookings', body, { headers: { 'Idempotency-Key': crypto.randomUUID() } })).data,
  modify: async (bookingId: string, body: Record<string, unknown>) =>
    (await client.put(`/bookings/${bookingId}`, body)).data,
  cancel: async (bookingId: string, employeeId: string) =>
    (await client.delete<EmployeeBooking>(`/bookings/${bookingId}`, { params: { employeeId } })).data,
};
