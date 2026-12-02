import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import {
  Home, Layers, Database, LineChart, Share2, BarChart3, FileText, Settings,
  ChevronDown, Compass, Send, ChevronUp, PanelLeft, PanelRightClose, PanelRightOpen, ArrowLeft,
  Square, Box, Sparkles, Check,
} from 'lucide-react';
import { IndiaMap, type RiskPoint } from './IndiaMap';
import { DataClassBadge } from '../../../components/platform/DataClassBadge';
import { ObservedBaseline } from '../../../components/platform/ObservedBaseline';
import { ValidationScorecard } from '../../../components/platform/ValidationScorecard';
import { TopBarActions } from '../../../components/platform/TopBarActions';
import { LayoutToggle, usePersistedState, type Orientation } from '../../../components/platform/LayoutToggle';
import { AppTopBar, AppSidebar } from '../../../components/platform/AppShell';

const RAIL = [
  { I: Home, label: 'Overview', path: '/platform' },
  { I: Layers, label: 'Scenarios', path: '/freight/scenario' },
  { I: Database, label: 'Data registry', path: '/data' },
  { I: LineChart, label: 'Freight', path: '/freight' },
  { I: Share2, label: 'Twin', path: '/twin' },
  { I: BarChart3, label: 'Agents', path: '/agents' },
  { I: FileText, label: 'Data', path: '/data' },
  { I: Settings, label: 'Home', path: '/' },
];

export const BRAND = 'linear-gradient(110deg, #642DF5 0%, #315CEB 58%, #06B6D4 100%)';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

// Honest status chip (T2): polls platform health; shows Live / Heuristic / Offline.
const HealthChip: React.FC = () => {
  const [h, setH] = useState<{ status: string; data_mode?: string } | null>(null);
  useEffect(() => {
    let alive = true;
    const ping = () => fetch(`${API_BASE}/api/v2/platform/health`)
      .then((r) => r.json()).then((d) => alive && setH(d)).catch(() => alive && setH({ status: 'offline' }));
    ping();
    const t = setInterval(ping, 30000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  const offline = !h || h.status === 'offline';
  const heuristic = h && h.status !== 'offline' && (h.data_mode === 'heuristic');
  const color = offline ? '#DC4545' : heuristic ? '#E99A20' : '#16A36A';
  const bg = offline ? '#FEE2E2' : heuristic ? '#FEF3E2' : '#DCFCE7';
  const label = offline ? 'Backend offline' : heuristic ? 'Live · heuristic data' : 'System live';
  return (
    <span className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold" style={{ background: bg, color }}>
      <span className="w-2 h-2 rounded-full" style={{ background: color }} /> {label}
    </span>
  );
};

export type AgentItem = { name: string; desc: string; status: 'RUNNING' | 'IDLE' | 'DONE'; icon: React.ComponentType<any>; progress: number };
export type KPI = { label: string; value: string; delta?: string; up?: boolean; icon: React.ComponentType<any> };
export type LogItem = { time: string; text: string; color: string };

export type DashboardConfig = {
  product: 'Freight' | 'Twin';
  subtitle: string;
  contextLabel: string;
  scenarioLabel: string;
  rightTabs: string[];
  rightTitle: string;
  agents: AgentItem[];
  cotTabs: string[];
  cotText: string;
  askPlaceholder: string;
  kpis: KPI[];
  mapVariant: 'freight' | 'twin';
  corridorLabel: string;
  dataClass?: string;
  runId?: string;
  runAt?: string;
  reviewStatus?: string;
  risks?: RiskPoint[];
  leftPanel: React.ReactNode;
  bottomCharts: React.ReactNode;
};

// Human-in-the-loop review (T21): approve/reject a persisted run before it informs a decision.
const ReviewControls: React.FC<{ runId: string; initial?: string }> = ({ runId, initial }) => {
  const [status, setStatus] = useState(initial || 'draft');
  const [busy, setBusy] = useState(false);
  const act = async (action: 'approve' | 'reject') => {
    setBusy(true);
    try {
      const r = await fetch(`${API_BASE}/api/v2/runs/${runId}/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (r.ok) { const d = await r.json(); setStatus(d.review?.status || action + 'd'); }
    } catch { /* ignore */ } finally { setBusy(false); }
  };
  if (status === 'approved' || status === 'rejected') {
    const ok = status === 'approved';
    return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5" style={ok ? { background: '#DCFCE7', color: '#16A36A' } : { background: '#FEE2E2', color: '#DC4545' }}>{ok ? <Check className="w-3.5 h-3.5" /> : null}{ok ? 'Approved' : 'Rejected'}</span>;
  }
  return (
    <span className="flex items-center gap-1.5">
      <button disabled={busy} onClick={() => act('approve')} className="px-2.5 h-7 rounded-lg text-[11px] font-bold disabled:opacity-50" style={{ background: '#DCFCE7', color: '#16A36A' }}>Approve</button>
      <button disabled={busy} onClick={() => act('reject')} className="px-2.5 h-7 rounded-lg text-[11px] font-bold disabled:opacity-50" style={{ background: '#FEE2E2', color: '#DC4545' }}>Reject</button>
    </span>
  );
};

const Pill: React.FC<{ children: React.ReactNode; active?: boolean; onClick?: () => void }> = ({ children, active, onClick }) => (
  <button onClick={onClick} className="px-3 py-1 rounded-lg text-sm font-semibold transition-colors"
    style={active ? { background: 'linear-gradient(110deg,#642DF5,#315CEB)', color: '#fff' } : { color: '#64748B' }}>
    {children}
  </button>
);

type MenuItem = { label: string; onClick: () => void; active?: boolean };

const Dropdown: React.FC<{ label: string; items: MenuItem[] }> = ({ label, items }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="flex items-center gap-1.5 px-3 h-9 rounded-xl border border-[#E2E8F0] bg-white text-[#334155] text-[12.5px] font-semibold hover:border-[#C7D2FE] whitespace-nowrap">
        <span className="truncate max-w-[150px]">{label}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-[#94A3B8] transition-transform shrink-0 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="menu-enter absolute left-0 top-full mt-2 min-w-[240px] rounded-2xl border border-[#E2E8F0] bg-white p-1.5 shadow-xl z-[60]">
          {items.map((it) => (
            <button key={it.label} onClick={() => { setOpen(false); it.onClick(); }}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#334155] hover:bg-[#F8F7FC] hover:text-[#6425F5] transition-colors flex items-center justify-between">
              {it.label}{it.active && <Check className="w-4 h-4 text-[#5B3DF5]" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// Dashboard page sub-toolbar — the dashboard-specific controls live here, under the
// shared app top bar, so the global nav stays slim and consistent across the app.
const DashToolbar: React.FC<{ cfg: DashboardConfig; orientation: Orientation; setOrientation: (o: Orientation) => void }> = ({ cfg, orientation, setOrientation }) => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'2D' | '3D'>('2D');
  const base = cfg.product === 'Twin' ? '/twin' : '/freight';
  const studio = `${base}/scenario`;
  const contextItems: MenuItem[] = [
    { label: 'Freight — India Freight Corridor', onClick: () => navigate('/freight'), active: cfg.product === 'Freight' },
    { label: 'Twin — JNPA Port Operations', onClick: () => navigate('/twin'), active: cfg.product === 'Twin' },
    { label: 'Data Registry', onClick: () => navigate('/data') },
  ];
  const scenarioItems: MenuItem[] = [
    { label: 'Open Scenario Studio…', onClick: () => navigate(studio) },
    { label: 'Reset to baseline', onClick: () => navigate(base) },
    { label: 'New scenario', onClick: () => navigate(studio) },
  ];
  return (
    <div className="sticky top-0 z-30 flex items-center gap-2 px-5 h-12 bg-white/85 backdrop-blur-xl border-b border-[#EEF0F6] overflow-x-auto shrink-0">
      <span className="px-3 py-1 rounded-full text-[12.5px] font-bold text-white shrink-0" style={{ background: 'linear-gradient(110deg,#642DF5,#315CEB)' }}>{cfg.product}</span>
      <span className="text-[#64748B] text-[12.5px] font-semibold pr-1 hidden lg:inline shrink-0">{cfg.subtitle}</span>
      <Dropdown label={cfg.contextLabel} items={contextItems} />
      <Dropdown label={cfg.scenarioLabel} items={scenarioItems} />
      <button onClick={() => navigate(studio)} className="px-3.5 h-9 rounded-xl text-[12.5px] font-semibold hover:brightness-95 shrink-0" style={{ color: '#4325C7', background: '#EDE9FE' }}>Compare</button>
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F1F5F9] shrink-0">
        <Pill active={mode === '2D'} onClick={() => setMode('2D')}><span className="inline-flex items-center gap-1.5"><Square className="w-3.5 h-3.5" /> 2D</span></Pill>
        <Pill active={mode === '3D'} onClick={() => setMode('3D')}><span className="inline-flex items-center gap-1.5"><Box className="w-3.5 h-3.5" /> 3D</span></Pill>
      </div>
      <LayoutToggle value={orientation} onChange={setOrientation} />
      <div className="ml-auto shrink-0"><HealthChip /></div>
    </div>
  );
};

const IconRail: React.FC<{ open: boolean }> = ({ open }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <nav className={`hidden md:flex flex-col gap-1 shrink-0 bg-white/80 backdrop-blur-xl border-r border-[#EEF0F6] py-4 transition-all duration-200 ${open ? 'w-[208px] px-3 items-stretch' : 'w-16 px-0 items-center'}`}>
      {RAIL.map((item) => {
        const active = item.path === pathname;
        return (
          <button key={item.label} onClick={() => item.path && navigate(item.path)}
            title={item.label} aria-current={active ? 'page' : undefined}
            className={`relative h-10 rounded-xl flex items-center ${open ? 'w-full px-3 gap-3' : 'w-10 justify-center'} ${active ? '' : 'hover:bg-[#F3F1FB]'}`}
            style={active ? { background: '#EDE9FE', color: '#5B3DF5' } : { color: '#94A3B8' }}
            onMouseOver={(e) => { if (!active) e.currentTarget.style.color = '#5B3DF5'; }}
            onMouseOut={(e) => { if (!active) e.currentTarget.style.color = '#94A3B8'; }}>
            {active && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full" style={{ background: BRAND }} />}
            <item.I className="w-[20px] h-[20px] shrink-0" strokeWidth={active ? 2.1 : 1.8} />
            {open && <span className="text-sm font-semibold whitespace-nowrap" style={active ? { color: '#4325C7' } : { color: '#64748B' }}>{item.label}</span>}
          </button>
        );
      })}
    </nav>
  );
};

const AgentCard: React.FC<{ a: AgentItem }> = ({ a }) => (
  <div className="dash-agent p-4 rounded-2xl border border-[#E2E8F0] mb-3 transition-[box-shadow,border-color] duration-200 hover:border-[#D9CEFB] hover:shadow-[0_6px_18px_rgba(91,61,245,0.07)]">
    <div className="flex items-start gap-3">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: '#EDE9FE', color: '#5B3DF5' }}><a.icon className="w-5 h-5" /></div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-[#172033] text-[0.95rem] truncate">{a.name}</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0"
            style={a.status === 'DONE' ? { background: '#DCFCE7', color: '#16A36A' }
              : a.status === 'RUNNING' ? { background: '#EDE9FE', color: '#5B3DF5' }
              : { background: '#F1F5F9', color: '#94A3B8' }}>{a.status}</span>
        </div>
        <div className="text-[#64748B] text-xs mt-0.5 leading-snug">{a.desc}</div>
        <div className="mt-2.5 h-1.5 rounded-full bg-[#EEF1F6] overflow-hidden">
          <div className="h-full rounded-full" style={{ width: `${a.progress}%`, background: a.status === 'IDLE' ? '#CBD5E1' : BRAND, transition: 'width 600ms cubic-bezier(0.23,1,0.32,1)' }} />
        </div>
      </div>
    </div>
  </div>
);

const AgentPanel: React.FC<{ cfg: DashboardConfig; panelOpen: boolean; setPanelOpen: (v: boolean) => void }> = ({ cfg, panelOpen, setPanelOpen }) => {
  const [tab, setTab] = useState(cfg.rightTabs[0]);
  const [cot, setCot] = useState(cfg.cotTabs[0]);
  const [open, setOpen] = useState(true);
  if (!panelOpen) {
    return (
      <aside className="hidden lg:flex w-12 shrink-0 border-l border-[#E2E8F0] bg-white flex-col items-center py-4">
        <button onClick={() => setPanelOpen(true)} title="Show agents panel"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#5B3DF5] transition-colors">
          <PanelRightOpen className="w-5 h-5" strokeWidth={1.8} />
        </button>
        <div className="mt-3 text-[11px] font-semibold text-[#94A3B8] [writing-mode:vertical-rl] rotate-180 tracking-wide">{cfg.rightTitle}</div>
      </aside>
    );
  }
  return (
    <aside className="hidden lg:flex w-[360px] shrink-0 border-l border-[#E2E8F0] bg-white flex-col min-h-0">
      <div className="flex items-center gap-1 px-3 pt-3 pb-2 border-b border-[#E2E8F0]">
        {cfg.rightTabs.map((t) => (
          <button key={t} onClick={() => setTab(t)} className="px-3 py-1.5 rounded-lg text-sm font-semibold"
            style={t === tab ? { background: '#EDE9FE', color: '#4325C7' } : { color: '#64748B' }}>{t}</button>
        ))}
        <button onClick={() => setPanelOpen(false)} title="Collapse panel"
          className="ml-auto w-8 h-8 rounded-lg flex items-center justify-center text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#5B3DF5] transition-colors">
          <PanelRightClose className="w-[18px] h-[18px]" strokeWidth={1.8} />
        </button>
      </div>
      <div className="p-4 overflow-y-auto flex-1">
        <div className="font-bold text-[#172033] mb-3 flex items-center gap-2"><Compass className="w-4 h-4 text-[#5B3DF5]" /> {cfg.rightTitle}</div>
        {cfg.agents.map((a) => <AgentCard key={a.name} a={a} />)}

        <div className="mt-2 rounded-2xl border border-[#E2E8F0]">
          <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3">
            <span className="font-bold text-[#172033] flex items-center gap-2"><Sparkles className="w-4 h-4 text-[#5B3DF5]" /> Agent Reasoning Trace <span className="text-[#94A3B8] font-medium text-xs">(Auditable)</span></span>
            {open ? <ChevronUp className="w-4 h-4 text-[#94A3B8]" /> : <ChevronDown className="w-4 h-4 text-[#94A3B8]" />}
          </button>
          {open && (
            <div className="px-4 pb-4">
              <div className="flex items-center gap-1 mb-3">
                {cfg.cotTabs.map((t) => (
                  <button key={t} onClick={() => setCot(t)} className="px-2.5 py-1 rounded-lg text-xs font-semibold"
                    style={t === cot ? { background: '#EDE9FE', color: '#4325C7' } : { color: '#64748B' }}>{t}</button>
                ))}
              </div>
              <div className="flex gap-2 text-[0.92rem] text-[#334155] leading-relaxed">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0" style={{ background: '#5B3DF5' }} />
                <p>{cfg.cotText}</p>
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="p-3 border-t border-[#E2E8F0]">
        <div className="flex items-center gap-2 px-3 h-11 rounded-xl border border-[#E2E8F0]">
          <input placeholder={cfg.askPlaceholder} className="flex-1 bg-transparent outline-none text-sm text-[#172033] placeholder:text-[#94A3B8]" />
          <button className="text-white w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: BRAND }}><Send className="w-4 h-4" /></button>
        </div>
      </div>
    </aside>
  );
};

export const KpiTile: React.FC<{ k: KPI }> = ({ k }) => (
  <div className="dash-kpi p-4 rounded-2xl border border-[#E2E8F0] bg-white transition-[box-shadow,border-color] duration-200 hover:border-[#D9CEFB] hover:shadow-[0_8px_24px_rgba(91,61,245,0.08)]">
    <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: '#EDE9FE', color: '#5B3DF5' }}><k.icon className="w-5 h-5" /></div>
    <div className="text-[#64748B] text-xs font-medium mb-1">{k.label}</div>
    <div className="text-[#172033] text-xl font-extrabold">{k.value}</div>
    {k.delta && <div className="text-xs font-bold mt-1" style={{ color: k.up ? '#16A36A' : '#DC4545' }}>{k.delta}</div>}
  </div>
);

export const ProductDashboard: React.FC<{ cfg: DashboardConfig }> = ({ cfg }) => {
  const [sidebarOpen, setSidebarOpen] = usePersistedState<boolean>('digifi:app:sidebar', true);
  const [orientation, setOrientation] = usePersistedState<Orientation>('digifi:dash:orient', 'horizontal');
  const [agentOpen, setAgentOpen] = usePersistedState<boolean>('digifi:dash:agents', true);
  const vertical = orientation === 'vertical';
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add({ reduce: '(prefers-reduced-motion: reduce)', normal: '(prefers-reduced-motion: no-preference)' }, (c) => {
        if (c.conditions!.reduce) return;
        gsap.from('.dash-kpi', { autoAlpha: 0, y: 14, duration: 0.5, ease: 'power3.out', stagger: 0.06, delay: 0.1 });
        gsap.from('.dash-agent', { autoAlpha: 0, x: 18, duration: 0.5, ease: 'power3.out', stagger: 0.08, delay: 0.15 });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="h-screen flex flex-col" style={{ background: '#F8FAFC' }}>
      <AppTopBar open={sidebarOpen} setOpen={setSidebarOpen} title={cfg.product} />
      <div className="flex flex-1 min-h-0">
        <AppSidebar open={sidebarOpen} />
        <div className="flex-1 min-w-0 flex flex-col overflow-y-auto">
          <DashToolbar cfg={cfg} orientation={orientation} setOrientation={setOrientation} />
          <div className={`gap-5 p-5 ${vertical ? 'flex flex-col' : 'flex min-h-[560px]'}`}>
            <div className={vertical ? 'w-full' : 'w-[340px] shrink-0'}>{cfg.leftPanel}</div>
            <div className={`min-w-0 ${vertical ? 'w-full h-[460px]' : 'flex-1'}`}><IndiaMap variant={cfg.mapVariant} corridorLabel={cfg.corridorLabel} risks={cfg.risks} /></div>
          </div>
          <div className={`px-5 pb-6 grid gap-5 ${vertical ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-3'}`}>
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
                <span className="font-bold text-[#172033]">{cfg.product === 'Twin' ? 'Key Operational KPIs' : 'Key Model Results (2030)'}</span>
                <div className="flex items-center gap-2">
                  {cfg.runId && (
                    <span className="text-[11px] text-[#94A3B8]" title={`Run ${cfg.runId}`}>
                      run <span className="font-mono text-[#64748B]">{cfg.runId.slice(0, 8)}</span>
                      {cfg.runAt ? ` · ${new Date(cfg.runAt).toLocaleString()}` : ''}
                    </span>
                  )}
                  {cfg.runId && <ReviewControls runId={cfg.runId} initial={cfg.reviewStatus} />}
                  <DataClassBadge dataClass={cfg.dataClass} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">{cfg.kpis.map((k) => <KpiTile key={k.label} k={k} />)}</div>
            </div>
            {cfg.bottomCharts}
          </div>
          <div className="px-5 pb-6 space-y-4">
            {cfg.mapVariant === 'freight' && <ValidationScorecard />}
            <ObservedBaseline product={cfg.mapVariant} defaultOpen={false} />
          </div>
        </div>
        <AgentPanel cfg={cfg} panelOpen={agentOpen} setPanelOpen={setAgentOpen} />
      </div>
    </div>
  );
};

export default ProductDashboard;
