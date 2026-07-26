export interface ApiErrorDetail { code: string; message: string; details?: Record<string, unknown> }
export interface ApiResponse<T> { success: boolean; data: T; error?: ApiErrorDetail; meta: { requestId: string; timestamp: string } }
export interface PageResponse<T> { content: T[]; page: number; size: number; totalElements: number; totalPages: number; last: boolean }

export interface Organization {
  id: string; code: string; name: string; defaultTimezone: string; status: string; version: number;
}
export interface Resource {
  id: string; code: string; name: string; type?: string; status: string; version: number; attributes: Record<string, unknown>;
}
export interface CapacityRow {
  locationId: string; locationName: string; facilityId: string; facilityName: string;
  facilityType: string;
  blockId: string; blockName: string; floorId: string; floorName: string;
  zoneId: string; zoneName: string; zoneType: string; totalSeats: number;
  activeSeats: number; bookableSeats: number; maintenanceSeats: number; inactiveSeats: number;
}
export interface Seat {
  id: string; seatNumber: string; seatCode: string; status: string; bookable: boolean;
  facilityId: string; floorId: string; zoneId?: string; x?: number; y?: number;
  rotationDegrees?: number; facing?: string; podCode?: string; amenitiesJson?: string; version: number;
}
export interface SeatNumberAvailability {
  occupiedCount: number; highestNumber?: number; suggestedStart: number; suggestedEnd: number;
  occupiedRanges: string[]; availableGaps: string[];
}
export interface ZoneLayout {
  id: string; zoneId: string; schemaVersion: number; coordinateSystem: 'NORMALIZED_100';
  geometryJson: string; status: string; version: number;
}
export interface AdminJob {
  jobId: string; type: string; status: string; requestedBy: string; result?: string; error?: string;
}
export interface SeatInventoryItem {
  id: string; seatNumber: string; seatCode: string; seatType: string; status: string; bookable: boolean;
  locationId: string; locationName: string; facilityId: string; facilityName: string; blockId: string; blockName: string;
  floorId: string; floorName: string; zoneId?: string; zoneName: string; zoneType: string; classification: string;
  allocationStatus: 'ALLOCATED' | 'UNALLOCATED'; projectId?: string; projectCode?: string; projectName?: string;
  allocationType?: string; allocationFrom?: string; allocationTo?: string;
  x?: number; y?: number; rotationDegrees?: number; facing?: string; podCode?: string; amenitiesJson?: string;
  mapAssetUri?: string; version: number;
}
export interface Project { id: string; organizationId: string; code: string; name: string; costCenter?: string; status: string; startDate?: string; endDate?: string; version: number }
export interface AllocationPreview { valid: boolean; requestedSeats: number; conflictingSeatCodes: string[]; unavailableSeatCodes: string[] }
export interface ProjectAllocation { id: string; projectId: string; projectCode: string; projectName: string; facilityId: string; facilityName: string; allocationType: string; totalSeats: number; effectiveFrom: string; effectiveTo?: string; status: string; seatCodes: string[]; createdBy: string; version: number }
export interface AllocationSeat { seatId: string; seatCode: string; seatNumber: string; zoneName: string; released: boolean; releasedAt?: string; releaseReason?: string }
