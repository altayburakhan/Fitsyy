import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Members from './pages/Members';
import CalendarPage from './pages/CalendarPage';
import Staff from './pages/Staff';
import Finance from './pages/Finance';
import Activities from './pages/Activities';
import Settings from './pages/Settings';
import Equipment from './pages/Equipment';
import Courts from './pages/Courts';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
import { cn } from './lib/utils';

function Layout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 1024);

  return (
    <div className="flex min-h-screen">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(c => !c)} />
      <main
        className={cn(
          'min-h-screen flex-1 p-4 transition-[margin-left] duration-300 ease-in-out sm:p-6',
          collapsed ? 'ml-20' : 'ml-20 lg:ml-64'
        )}
      >
        <div className="mx-auto max-w-[1280px]">{children}</div>
      </main>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (!profile?.gym_id) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

function RoleRoute({ roles, children }: { roles: string[]; children: React.ReactNode }) {
  const { profile } = useAuth();
  if (!profile) return null;
  if (!roles.includes(profile.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function GymTypeRoute({ types, children }: { types: string[]; children: React.ReactNode }) {
  const { profile } = useAuth();
  if (!profile) return null;
  if (!types.includes(profile.gymType)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  const { user, profile, loading } = useAuth();
  if (loading) return null;

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/onboarding" element={
        !user ? <Navigate to="/login" replace /> :
        profile?.gym_id ? <Navigate to="/" replace /> :
        <Onboarding />
      } />
      <Route path="/" element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} />
      <Route path="/members" element={<ProtectedRoute><Layout><Members /></Layout></ProtectedRoute>} />
      <Route path="/calendar" element={<ProtectedRoute><Layout><CalendarPage /></Layout></ProtectedRoute>} />
      <Route path="/equipment" element={<ProtectedRoute><GymTypeRoute types={['fitness']}><Layout><Equipment /></Layout></GymTypeRoute></ProtectedRoute>} />
      <Route path="/courts" element={<ProtectedRoute><GymTypeRoute types={['sports']}><Layout><Courts /></Layout></GymTypeRoute></ProtectedRoute>} />
      <Route path="/staff" element={<ProtectedRoute><RoleRoute roles={['owner', 'manager']}><Layout><Staff /></Layout></RoleRoute></ProtectedRoute>} />
      <Route path="/finance" element={<ProtectedRoute><RoleRoute roles={['owner', 'manager']}><Layout><Finance /></Layout></RoleRoute></ProtectedRoute>} />
      <Route path="/activities" element={<ProtectedRoute><Layout><Activities /></Layout></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><Layout><Settings /></Layout></ProtectedRoute>} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
