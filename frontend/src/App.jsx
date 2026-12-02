import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import './App.css';
import { PaymentPage } from './pages/PaymentPage';
import { LandingPage } from './pages/LandingPage';   // new unified landing (own nav)
import { CommonHeader } from './components/CommonHeader';
import { HeaderProvider } from './context/HeaderContext';

const OWN_NAV_PATHS = ['/', '/pay', '/platform', '/twin', '/freight', '/data', '/agents'];

// T4d — code-split: lazy-load heavy routes (deck.gl/three.js demo, admin, platform).
// Guard against stale chunks after a redeploy: a failed dynamic import reloads once
// to fetch the fresh build (throttled to avoid reload loops).
const named = (p, key) => lazy(() =>
  p()
    .then((m) => ({ default: m[key] }))
    .catch((err) => {
      const K = 'digifi:chunkReloadAt';
      const last = Number(sessionStorage.getItem(K) || 0);
      if (Date.now() - last > 10000) {
        sessionStorage.setItem(K, String(Date.now()));
        window.location.reload();
        return new Promise(() => {}); // hang until reload
      }
      throw err;
    })
);
const DemoPage = named(() => import('./pages/DemoPage'), 'DemoPage');
const PortSelectionPage = named(() => import('./pages/PortSelectionPage'), 'PortSelectionPage');
const AdminDashboard = named(() => import('./pages/admin/AdminDashboard'), 'AdminDashboard');
const AdminPage = named(() => import('./pages/AdminPage'), 'AdminPage');
const UsersHome = named(() => import('./pages/UsersHome'), 'UsersHome');
const PlatformHome = named(() => import('./pages/platform/PlatformHome'), 'PlatformHome');
const DataPage = named(() => import('./pages/platform/DataRegistry'), 'DataRegistry');
const AgentsPage = named(() => import('./pages/platform/PlatformHome'), 'AgentsPage');
const FreightStudio = named(() => import('./pages/platform/FreightStudio'), 'FreightStudio');
const ExportStudio = named(() => import('./pages/platform/ExportStudio'), 'ExportStudio');
const TwinStudio = named(() => import('./pages/platform/TwinStudio'), 'TwinStudio');
const FreightDashboard = named(() => import('./pages/platform/dashboard/FreightDashboard'), 'FreightDashboard');
const TwinDashboard = named(() => import('./pages/platform/dashboard/TwinDashboard'), 'TwinDashboard');

const RouteFallback = () => (
  <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B' }}>Loading…</div>
);

const PLATFORM_PATHS = ['/platform', '/twin', '/freight', '/data', '/agents'];

import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

function RouteTracker() {
  const location = useLocation();
  useEffect(() => {
    console.log("📍 Route transition:", location.pathname);
  }, [location]);
  return null;
}

// Platform routes render their own PlatformNav, so hide the marketing header there.
function ConditionalHeader() {
  const location = useLocation();
  const ownNav = OWN_NAV_PATHS.some(
    (p) => location.pathname === p || (p !== '/' && location.pathname.startsWith(p + '/'))
  );
  if (ownNav) return null;   // these pages render their own nav
  return <CommonHeader />;
}

function App() {
  return (
    <ConfigProvider locale={zhCN}>
      <HeaderProvider>
          <BrowserRouter>
            <ConditionalHeader />
            <RouteTracker />
            <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/pay" element={<LandingPage />} />
              
              <Route path="/usershome" element={<UsersHome />} />
              
              {/* Auth removed — public demo. Any legacy sign-in links go home. */}
              <Route path="/sign-in/*" element={<Navigate to="/platform" replace />} />
              <Route path="/sign-up/*" element={<Navigate to="/platform" replace />} />

              {/* Core experience is open — visitors go straight in, no sign-in gate */}
              <Route path="/port" element={<PortSelectionPage />} />
              <Route path="/demo" element={<DemoPage />} />

              {/* Digifi platform — India export freight dashboards + scenario studios */}
              <Route path="/platform" element={<PlatformHome />} />
              <Route path="/twin" element={<TwinDashboard />} />
              <Route path="/twin/scenario" element={<TwinStudio />} />
              <Route path="/freight" element={<FreightDashboard />} />
              <Route path="/freight/scenario" element={<FreightStudio />} />
              <Route path="/freight/export" element={<ExportStudio />} />
              <Route path="/freight/data" element={<DataPage />} />
              <Route path="/data" element={<DataPage />} />
              <Route path="/agents" element={<AgentsPage />} />
              <Route path="/admin" element={<AdminPage />} />
            </Routes>
            </Suspense>
          </BrowserRouter>
      </HeaderProvider>
    </ConfigProvider>
  );
}

export default App;
