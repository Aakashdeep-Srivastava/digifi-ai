import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import {
  SignedIn,
  SignedOut,
  RedirectToSignIn,
  SignIn,
  SignUp,
  UserButton
} from '@clerk/clerk-react';
import './App.css';
import { DemoPage } from './pages/DemoPage';
import { PaymentPage } from './pages/PaymentPage';
import { PortSelectionPage } from './pages/PortSelectionPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { CommonHeader } from './components/CommonHeader';
import { HeaderProvider } from './context/HeaderContext';

import { SignInPage } from './pages/SignInPage';
import { AdminPage } from './pages/AdminPage';
import { UsersHome } from './pages/UsersHome';

// Digifi platform (India export freight) — Twin + Freight dashboards + scenario studios
import { PlatformHome, DataPage, AgentsPage } from './pages/platform/PlatformHome';
import { FreightStudio } from './pages/platform/FreightStudio';
import { TwinStudio } from './pages/platform/TwinStudio';
import { FreightDashboard } from './pages/platform/dashboard/FreightDashboard';
import { TwinDashboard } from './pages/platform/dashboard/TwinDashboard';

const PLATFORM_PATHS = ['/platform', '/twin', '/freight', '/data', '/agents'];

// Import publishable key
const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

if (!PUBLISHABLE_KEY) {
  throw new Error("Missing Publishable Key")
}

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
  const isPlatform = PLATFORM_PATHS.some(
    (p) => location.pathname === p || location.pathname.startsWith(p + '/')
  );
  if (isPlatform) return null;
  return <CommonHeader />;
}

function App() {
  return (
    <ConfigProvider locale={zhCN}>
      <HeaderProvider>
          <BrowserRouter>
            <ConditionalHeader />
            <RouteTracker />
            <Routes>
              <Route path="/" element={<Navigate to="/pay" replace />} />
              <Route path="/pay" element={<PaymentPage />} />
              
              <Route path="/usershome" element={<UsersHome />} />
              
              {/* Authentication Routes */}
              <Route path="/sign-in/*" element={<SignInPage />} />
              <Route
                path="/sign-up/*"
                element={<div style={{ display: 'flex', justifyContent: 'center', padding: '50px' }}><SignUp routing="path" path="/sign-up" /></div>}
              />

              {/* Core experience is open — visitors go straight in, no sign-in gate */}
              <Route path="/port" element={<PortSelectionPage />} />
              <Route path="/demo" element={<DemoPage />} />

              {/* Digifi platform — India export freight dashboards + scenario studios */}
              <Route path="/platform" element={<PlatformHome />} />
              <Route path="/twin" element={<TwinDashboard />} />
              <Route path="/twin/scenario" element={<TwinStudio />} />
              <Route path="/freight" element={<FreightDashboard />} />
              <Route path="/freight/scenario" element={<FreightStudio />} />
              <Route path="/data" element={<DataPage />} />
              <Route path="/agents" element={<AgentsPage />} />
              <Route
                path="/admin"
                element={
                  <>
                    <SignedIn>
                      <AdminPage />
                    </SignedIn>
                    <SignedOut>
                      <RedirectToSignIn />
                    </SignedOut>
                  </>
                }
              />
            </Routes>
          </BrowserRouter>
      </HeaderProvider>
    </ConfigProvider>
  );
}

export default App;
