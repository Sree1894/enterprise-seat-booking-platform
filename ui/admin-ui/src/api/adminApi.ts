import { api } from './client';
import type { AdminJob, AllocationPreview, AllocationSeat, ApiResponse, CapacityRow, Organization, PageResponse, Project, ProjectAllocation, Resource, Seat, SeatInventoryItem, SeatNumberAvailability, ZoneLayout } from '../types/api';

const data = <T>(response: { data: ApiResponse<T> }) => response.data.data;

export const adminApi = {
  organizations: async () => data(await api.get<ApiResponse<PageResponse<Organization>>>('/organizations', { params: { page: 0, size: 100 } })),
  createOrganization: async (body: { code: string; name: string; defaultTimezone: string }) => data(await api.post<ApiResponse<Organization>>('/organizations', body)),
  locations: async (orgId: string) => data(await api.get<ApiResponse<PageResponse<Resource>>>(`/organizations/${orgId}/locations`, { params: { page: 0, size: 100 } })),
  createLocation: async (orgId: string, body: Record<string, unknown>) => data(await api.post<ApiResponse<Resource>>(`/organizations/${orgId}/locations`, body)),
  facilities: async (locationId: string) => data(await api.get<ApiResponse<PageResponse<Resource>>>(`/locations/${locationId}/facilities`, { params: { page: 0, size: 100 } })),
  createFacility: async (locationId: string, body: Record<string, unknown>) => data(await api.post<ApiResponse<Resource>>(`/locations/${locationId}/facilities`, body)),
  blocks: async (facilityId: string) => data(await api.get<ApiResponse<Resource[]>>(`/facilities/${facilityId}/blocks`)),
  createBlock: async (facilityId: string, body: Record<string, unknown>) => data(await api.post<ApiResponse<Resource>>(`/facilities/${facilityId}/blocks`, body)),
  floors: async (blockId: string) => data(await api.get<ApiResponse<Resource[]>>(`/blocks/${blockId}/floors`)),
  createFloor: async (blockId: string, body: Record<string, unknown>) => data(await api.post<ApiResponse<Resource>>(`/blocks/${blockId}/floors`, body)),
  zones: async (floorId: string) => data(await api.get<ApiResponse<Resource[]>>(`/floors/${floorId}/zones`)),
  createZone: async (floorId: string, body: Record<string, unknown>) => data(await api.post<ApiResponse<Resource>>(`/floors/${floorId}/zones`, body)),
  zoneLayout: async (zoneId: string) => data(await api.get<ApiResponse<ZoneLayout>>(`/zones/${zoneId}/layout`)),
  saveZoneLayout: async (zoneId: string, body: { schemaVersion: number; coordinateSystem: 'NORMALIZED_1' | 'NORMALIZED_100'; geometryJson: string }, version?: number) =>
    data(await api.put<ApiResponse<ZoneLayout>>(`/zones/${zoneId}/layout`, body, { headers: version == null ? undefined : { 'If-Match': version } })),
  analyzeZoneLayout: async (zoneId: string, image: File, zoneName: string, notes: string) => {
    const form = new FormData();
    form.append('image', image);
    form.append('zoneName', zoneName);
    form.append('notes', notes);
    return data(await api.post<ApiResponse<{ geometryJson: string }>>(`/zones/${zoneId}/layout/analyze`, form, {
      timeout: 180_000,
      headers: { 'Content-Type': 'multipart/form-data' },
    }));
  },
  updateZoneMapBoundary: async (zone: Resource, body: { x: number; y: number; width: number; height: number }) => data(await api.put<ApiResponse<Resource>>(`/zones/${zone.id}/map-boundary`, body, { headers: { 'If-Match': zone.version } })),
  updateResource: async (type: string, resource: Resource, body: Record<string, unknown>) => data(await api.put<ApiResponse<Resource>>(`/${type}/${resource.id}`, body, { headers: { 'If-Match': resource.version } })),
  deactivateResource: async (type: string, resource: Resource) => data(await api.delete<ApiResponse<Resource>>(`/${type}/${resource.id}`, { headers: { 'If-Match': resource.version } })),
  changeResourceStatus: async (type: string, resource: Resource, action: 'activate' | 'deactivate') => data(await api.post<ApiResponse<Resource>>(`/${type}/${resource.id}/${action}`, undefined, { headers: { 'If-Match': resource.version } })),
  capacity: async (params: Record<string, string | undefined> = {}) => data(await api.get<ApiResponse<CapacityRow[]>>('/seat-capacity/by-zone', { params })),
  seats: async (floorId: string, page = 0, size = 100) => data(await api.get<ApiResponse<PageResponse<Seat>>>('/seats', { params: { floorId, page, size } })),
  seatInventory: async (params: Record<string, string | number | boolean | undefined>) => data(await api.get<ApiResponse<PageResponse<SeatInventoryItem>>>('/seats/inventory', { params })),
  previewSeats: async (floorId: string, body: Record<string, unknown>) => data(await api.post<ApiResponse<Seat[]>>(`/floors/${floorId}/seats/bulk-preview`, body)),
  generateSeats: async (floorId: string, body: Record<string, unknown>) => data(await api.post<ApiResponse<Seat[]>>(`/floors/${floorId}/seats/bulk`, body)),
  seatNumberAvailability: async (facilityId: string, requestedCount = 10) => data(await api.get<ApiResponse<SeatNumberAvailability>>(`/facilities/${facilityId}/seat-number-availability`, { params: { requestedCount } })),
  changeSeatStatus: async (seat: Seat, action: 'activate' | 'deactivate' | 'retire' | 'restore') => data(await api.post<ApiResponse<Seat>>(`/seats/${seat.id}/${action}`, undefined, { headers: { 'If-Match': seat.version } })),
  changeSeatBookability: async (seat: Seat, bookable: boolean) => data(await api.put<ApiResponse<Seat>>(`/seats/${seat.id}/bookability`, { bookable }, { headers: { 'If-Match': seat.version } })),
  updateSeatPosition: async (seat: SeatInventoryItem, x: number, y: number) => data(await api.put<ApiResponse<Seat>>(`/seats/${seat.id}/position`, { x, y }, { headers: { 'If-Match': seat.version } })),
  unmapSeatPosition: async (seat: SeatInventoryItem) => data(await api.delete<ApiResponse<Seat>>(`/seats/${seat.id}/position`, { headers: { 'If-Match': seat.version } })),
  updateSeatAmenities: async (seat: SeatInventoryItem, amenities: string[]) => data(await api.put<ApiResponse<Seat>>(`/seats/${seat.id}/amenities`, { amenities }, { headers: { 'If-Match': seat.version } })),
  submitJob: async (path: 'hr-syncs' | 'seat-capacity/exports' | 'audit-exports' | 'seat-imports' | 'odc-merges', parameters: Record<string, unknown>) => data(await api.post<ApiResponse<AdminJob>>(`/${path}`, { parameters })),
  getJob: async (id: string) => data(await api.get<ApiResponse<AdminJob>>(`/admin-jobs/${id}`)),
  cancelJob: async (id: string) => data(await api.post<ApiResponse<AdminJob>>(`/admin-jobs/${id}/cancel`)),
  projects: async (organizationId: string) => data(await api.get<ApiResponse<Project[]>>(`/organizations/${organizationId}/projects`)),
  createProject: async (organizationId: string, body: Record<string, unknown>) => data(await api.post<ApiResponse<Project>>(`/organizations/${organizationId}/projects`, body)),
  previewAllocation: async (projectId: string, body: Record<string, unknown>) => data(await api.post<ApiResponse<AllocationPreview>>(`/projects/${projectId}/allocations/preview`, body)),
  createAllocation: async (projectId: string, body: Record<string, unknown>) => data(await api.post<ApiResponse<ProjectAllocation>>(`/projects/${projectId}/allocations`, body)),
  allocations: async (projectId: string) => data(await api.get<ApiResponse<ProjectAllocation[]>>(`/projects/${projectId}/allocations`)),
  allocationSeats: async (allocationId: string) => data(await api.get<ApiResponse<AllocationSeat[]>>(`/project-allocations/${allocationId}/seats`)),
  releaseAllocationSeats: async (allocation: ProjectAllocation, seatIds: string[], reason: string) => data(await api.post<ApiResponse<ProjectAllocation>>(`/project-allocations/${allocation.id}/seats/release`, { seatIds, reason }, { headers: { 'If-Match': allocation.version } })),
  releaseAllocation: async (allocation: ProjectAllocation, reason: string) => data(await api.post<ApiResponse<ProjectAllocation>>(`/project-allocations/${allocation.id}/release`, { reason }, { headers: { 'If-Match': allocation.version } })),
};
