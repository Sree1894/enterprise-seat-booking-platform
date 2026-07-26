import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './layouts/AppShell';
import { LoadingState } from './components/StateViews';
import { useAuth } from './context/AuthContext';
import { LoginPage } from './features/auth/LoginPage';
import { EmployeeBookingPage } from './features/employee/EmployeeBookingPage';
import { Odc01DemoPage } from './features/demo/Odc01DemoPage';

const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage').then(m => ({ default: m.DashboardPage })));
const OrganizationsPage = lazy(() => import('./features/organizations/OrganizationsPage').then(m => ({ default: m.OrganizationsPage })));
const SeatsPage = lazy(() => import('./features/seats/SeatsPage').then(m => ({ default: m.SeatsPage })));
const WorkplacesPage = lazy(() => import('./features/workplaces/WorkplacesPage').then(m => ({ default: m.WorkplacesPage })));
const OdcPage = lazy(() => import('./features/odcs/OdcPage').then(m => ({ default: m.OdcPage })));
const OperationsPage = lazy(() => import('./features/operations/OperationsPage').then(m => ({ default: m.OperationsPage })));
const AllocationsPage = lazy(() => import('./features/allocations/AllocationsPage').then(m => ({ default: m.AllocationsPage })));
const FloorMapDesignerPage = lazy(() => import('./features/operations/FloorMapDesignerPage').then(m => ({ default: m.FloorMapDesignerPage })));

export default function App() {
  const auth = useAuth();
  if (window.location.pathname === '/demo/odc-01') return <Odc01DemoPage />;
  if (!auth.user) return <LoginPage />;
  if (auth.user.role === 'EMPLOYEE') return <EmployeeBookingPage />;
  return <AppShell><Suspense fallback={<LoadingState label="Opening admin module…" />}><Routes><Route path="/" element={<DashboardPage />} /><Route path="/organizations" element={<OrganizationsPage />} /><Route path="/workplaces" element={<WorkplacesPage />} /><Route path="/seats" element={<SeatsPage />} /><Route path="/odcs" element={<OdcPage />} /><Route path="/allocations" element={<AllocationsPage />} /><Route path="/floor-map-designer" element={<FloorMapDesignerPage />} /><Route path="/operations" element={<OperationsPage />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes></Suspense></AppShell>;
}
