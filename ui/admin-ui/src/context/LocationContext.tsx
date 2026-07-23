import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../api/adminApi';

export interface GlobalLocation { id: string; name: string; organizationId: string; organizationName: string }
interface LocationContextValue { locations: GlobalLocation[]; selected?: GlobalLocation; selectedId: string; setSelectedId: (id: string) => void; loading: boolean }
const LocationContext = createContext<LocationContextValue | undefined>(undefined);
const storageKey = 'seatops.selectedLocationId';

export function LocationProvider({ children }: { children: ReactNode }) {
  const [selectedId, setSelectedId] = useState(() => localStorage.getItem(storageKey) ?? 'all');
  const query = useQuery({ queryKey: ['global-locations'], queryFn: async () => {
    const organizations = (await adminApi.organizations()).content;
    const pages = await Promise.all(organizations.map(async organization => ({ organization, locations: (await adminApi.locations(organization.id)).content })));
    return pages.flatMap(({ organization, locations }) => locations.filter(location => location.status === 'ACTIVE').map(location => ({ id: location.id, name: location.name, organizationId: organization.id, organizationName: organization.name })));
  }, staleTime: 60_000 });
  const locations = query.data ?? [];
  useEffect(() => { if (locations.length && selectedId !== 'all' && !locations.some(location => location.id === selectedId)) setSelectedId('all'); }, [locations, selectedId]);
  useEffect(() => { if (selectedId) localStorage.setItem(storageKey, selectedId); }, [selectedId]);
  const value = useMemo(() => ({ locations, selected: locations.find(location => location.id === selectedId), selectedId, setSelectedId, loading: query.isLoading }), [locations, selectedId, query.isLoading]);
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useGlobalLocation() {
  const value = useContext(LocationContext);
  if (!value) throw new Error('useGlobalLocation must be used inside LocationProvider');
  return value;
}
