import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutGrid, TrainFront, Layers, Database, Bot, ArrowLeft, PanelLeft, PanelLeftClose, Globe,
} from 'lucide-react';
import { TopBarActions } from './TopBarActions';
import { usePersistedState } from './LayoutToggle';

const BRAND = 'linear-gradient(110deg, #642DF5 0%, #315CEB 58%, #06B6D4 100%)';

/** The single, consistent app navigation — used on every app page. */
const NAV = [
  { label: 'Overview', path: '/platform', icon: LayoutGrid },
  { label: 'Freight', path: '/freight', icon: TrainFront },
  { label: 'Export', path: '/freight/export', icon: Globe },
  { label: 'Twin', path: '/twin', icon: Layers },
  { label: 'Data', path: '/data', icon: Database },
  { label: 'Agents', path: '/agents', icon: Bot },
];

/** The single active nav path = the longest nav path that prefixes the route, so a
 *  specific item (e.g. /freight/export) wins over a general one (/freight). */
const activePath = (pathname: string) =>
  NAV.map((n) => n.path)
    .filter((p) => pathname === p || (p !== '/platform' && pathname.startsWith(p)))
    .sort((a, b) => b.length - a.length)[0];

/** Persistent left sidebar. `open` is owned by the shell so the top-bar toggle and
 *  the sidebar stay in sync; collapse preference persists across pages. */
export const AppSidebar: React.FC<{ open: boolean }> = ({ open }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const current = activePath(pathname);
  return (
    <aside
      className={`hidden md:flex flex-col shrink-0 gap-1 bg-white/80 backdrop-blur-xl border-r border-[#EEF0F6] sticky top-14 h-[calc(100vh-56px)] transition-[width] duration-200 ${
        open ? 'w-[216px] p-3' : 'w-[68px] p-2.5'
      }`}
    >
      {NAV.map((item) => {
        const active = item.path === current;
        return (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            title={item.label}
            aria-current={active ? 'page' : undefined}
            className={`relative h-11 rounded-xl flex items-center ${open ? 'w-full px-3 gap-3' : 'w-full justify-center'} ${active ? '' : 'hover:bg-[#F3F1FB]'}`}
            style={active ? { background: '#EDE9FE', color: '#4325C7' } : { color: '#64748B' }}
            onMouseOver={(e) => { if (!active) e.currentTarget.style.color = '#4325C7'; }}
            onMouseOut={(e) => { if (!active) e.currentTarget.style.color = '#64748B'; }}
          >
            {active && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full" style={{ background: BRAND }} />}
            <item.icon className="w-[19px] h-[19px] shrink-0" strokeWidth={active ? 2.2 : 1.9} />
            {open && <span className="text-[0.92rem] font-semibold whitespace-nowrap">{item.label}</span>}
          </button>
        );
      })}
    </aside>
  );
};

/** Slim, consistent top bar: sidebar toggle · back · logo · title · page controls · actions. */
export const AppTopBar: React.FC<{
  open: boolean;
  setOpen: (v: boolean) => void;
  title?: string;
  children?: React.ReactNode; // page-specific controls slot
}> = ({ open, setOpen, title, children }) => {
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-50 h-14 flex items-center gap-2 px-3 sm:px-4 bg-white/85 backdrop-blur-xl border-b border-[#EEF0F6]">
      <button
        onClick={() => setOpen(!open)}
        aria-label="Toggle sidebar"
        aria-pressed={open}
        className="hidden md:flex w-9 h-9 rounded-xl items-center justify-center text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#5B3DF5] shrink-0"
      >
        {open ? <PanelLeftClose className="w-5 h-5" strokeWidth={1.9} /> : <PanelLeft className="w-5 h-5" strokeWidth={1.9} />}
      </button>
      <button
        onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
        aria-label="Go back"
        title="Back"
        className="w-9 h-9 rounded-xl flex items-center justify-center text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#5B3DF5] shrink-0"
      >
        <ArrowLeft className="w-5 h-5" strokeWidth={1.9} />
      </button>
      <button onClick={() => navigate('/')} title="Home" className="flex items-center gap-2 shrink-0">
        <img src="/digifi_icon.png" alt="digiFi" className="w-7 h-7 object-contain" />
        <span className="text-[1.02rem] font-extrabold tracking-tight text-[#172033] hidden sm:inline">digiFi AI</span>
      </button>
      {title && (
        <>
          <span className="text-[#CBD5E1] hidden md:inline">/</span>
          <span className="text-[0.92rem] font-semibold text-[#64748B] truncate hidden md:inline">{title}</span>
        </>
      )}
      <div className="flex items-center gap-2 min-w-0 flex-1 justify-end md:justify-start md:pl-2">{children}</div>
      <div className="ml-auto shrink-0"><TopBarActions /></div>
    </header>
  );
};

/** Full app shell for standard (window-scrolling) pages: top bar + sidebar + content. */
export const AppShell: React.FC<{ title?: string; topControls?: React.ReactNode; children: React.ReactNode }> = ({ title, topControls, children }) => {
  const [open, setOpen] = usePersistedState<boolean>('digifi:app:sidebar', true);
  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#F8FAFC' }}>
      <AppTopBar open={open} setOpen={setOpen} title={title}>{topControls}</AppTopBar>
      <div className="flex flex-1 min-h-0">
        <AppSidebar open={open} />
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
};

export default AppShell;
