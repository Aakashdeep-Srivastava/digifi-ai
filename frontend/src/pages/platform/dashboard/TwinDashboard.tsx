import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Container, CheckCircle2, Truck, AlertTriangle, Bot, CalendarClock, BarChart3,
  Activity, Clock, TrainFront, Check,
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, CartesianGrid } from 'recharts';
import { ProductDashboard, DashboardConfig, KPI } from './ProductDashboard';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const KPI_ICONS = [Activity, Clock, TrainFront, Truck];
const DEFAULT_PAYLOAD = {
  port: 'JNPA (Mumbai)', destination: 'Dadri ICD (NCR)', planning_window: 'Next 72 Hours',
  cargo_type: 'Container (Import)', scenarios: ['rail_evac'], objectives: ['max_teu', 'min_dwell'],
};
const PLACEHOLDER_KPIS: KPI[] = [
  { label: 'Evacuation Progress', value: '—', icon: Activity },
  { label: 'Avg. Dwell Time', value: '—', icon: Clock },
  { label: 'Rail Utilisation', value: '—', icon: TrainFront },
  { label: 'Truck Availability', value: '—', icon: Truck },
];

const CONTROLS = [
  { label: 'Rail Network', color: '#7C3AED' },
  { label: 'Road Network', color: '#A78BFA' },
  { label: 'DFC Corridor', color: '#06B6D4' },
  { label: 'Terminals (ICD/CFS)', color: '#EC4899' },
  { label: 'Ports', color: '#5B3DF5' },
];

const LeftPanel: React.FC<{ live: any }> = ({ live }) => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'ops' | 'layers'>('ops');
  const ops = [
    { icon: <Container className="w-[18px] h-[18px] text-[#5B3DF5]" />, label: 'Containers (Total)', value: live?.containers },
    { icon: <CheckCircle2 className="w-[18px] h-[18px]" style={{ color: '#16A36A' }} />, label: 'Ready for Evacuation', value: live?.ready },
    { icon: <Truck className="w-[18px] h-[18px] text-[#5B3DF5]" />, label: 'In Transit', value: live?.in_transit },
    { icon: <AlertTriangle className="w-[18px] h-[18px]" style={{ color: '#DC4545' }} />, label: 'At Risk (Delay)', value: live?.at_risk },
  ];
  const fmt = (v: any) => (v == null ? '—' : Number(v).toLocaleString('en-IN'));
  return (
    <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 h-full">
      <div className="flex gap-1 p-1 rounded-xl bg-[#F1F5F9] mb-5">
        <button onClick={() => setTab('ops')} className="flex-1 py-2 rounded-lg text-sm font-semibold" style={tab === 'ops' ? { background: 'linear-gradient(110deg,#642DF5,#315CEB)', color: '#fff' } : { color: '#64748B' }}>Operations View</button>
        <button onClick={() => { setTab('layers'); navigate('/twin/scenario'); }} className="flex-1 py-2 rounded-lg text-sm font-semibold" style={tab === 'layers' ? { background: '#fff', color: '#172033' } : { color: '#64748B' }}>Network Layers</button>
      </div>
      <div className="font-bold text-[#172033] mb-4">Live Operations (JNPA → Dadri)</div>
      {ops.map((o) => (
        <div key={o.label} className="flex items-center justify-between py-2.5 border-b border-[#F1F5F9] last:border-0">
          <span className="flex items-center gap-2.5 text-[#334155] text-sm">{o.icon}{o.label}</span>
          <span className="font-extrabold text-[#172033]">{fmt(o.value)}</span>
        </div>
      ))}
      <div className="font-bold text-[#172033] mt-5 mb-3">Network Controls</div>
      {CONTROLS.map((c) => (
        <label key={c.label} className="flex items-center justify-between py-2 cursor-pointer">
          <span className="flex items-center gap-2.5 text-sm text-[#334155]">
            <span className="w-4 h-4 rounded flex items-center justify-center text-white" style={{ background: '#5B3DF5' }}><Check className="w-2.5 h-2.5" strokeWidth={3.5} /></span>
            {c.label}
          </span>
          <span className="w-8 h-1 rounded-full" style={{ background: c.color }} />
        </label>
      ))}
    </div>
  );
};

const Bottom: React.FC<{ d: any; loading: boolean }> = ({ d, loading }) => {
  const curve = d?.evacuation_curve || [];
  const events = d?.events || [];
  return (
    <>
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="font-bold text-[#172033]">Evacuation Plan (Containers)</span>
          <span className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-[#64748B]"><span className="w-2.5 h-2.5 rounded-full" style={{ background: '#7C3AED' }} />Planned</span>
            <span className="flex items-center gap-1.5 text-[#64748B]"><span className="w-2.5 h-2.5 rounded-full" style={{ background: '#06B6D4' }} />Evacuated</span>
          </span>
        </div>
        <div className="h-[180px]">
          {loading ? <div className="text-[#94A3B8] text-sm">Running simulation…</div> : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={curve} margin={{ left: -18, right: 6, top: 6 }}>
                <defs>
                  <linearGradient id="gp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7C3AED" stopOpacity={0.35} /><stop offset="100%" stopColor="#7C3AED" stopOpacity={0} /></linearGradient>
                  <linearGradient id="ge" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#06B6D4" stopOpacity={0.35} /><stop offset="100%" stopColor="#06B6D4" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF1F6" vertical={false} />
                <XAxis dataKey="d" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v / 1000}K`} />
                <Area type="monotone" dataKey="planned" stroke="#7C3AED" strokeWidth={2} fill="url(#gp)" />
                <Area type="monotone" dataKey="evac" stroke="#06B6D4" strokeWidth={2} fill="url(#ge)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-center justify-between mb-4"><span className="font-bold text-[#172033]">System Event Log</span><span className="text-sm font-semibold" style={{ color: '#5B3DF5' }}>View All →</span></div>
        {loading && <div className="text-[#94A3B8] text-sm">Awaiting run…</div>}
        {events.map((l: any) => (
          <div key={l.time} className="flex gap-3 py-2.5 border-b border-[#F1F5F9] last:border-0">
            <span className="mt-1.5 w-2 h-2 rounded-full shrink-0" style={{ background: l.color }} />
            <div><span className="text-[#94A3B8] text-xs font-semibold mr-2">{l.time} UTC</span><span className="text-[#334155] text-sm">{l.text}</span></div>
          </div>
        ))}
      </div>
    </>
  );
};

const BASE: Omit<DashboardConfig, 'kpis' | 'dataClass' | 'cotText' | 'bottomCharts' | 'leftPanel'> = {
  product: 'Twin',
  subtitle: 'Operational Digital Twin',
  contextLabel: 'JNPA Port Operations',
  scenarioLabel: 'Scenario: Evacuation Plan',
  rightTabs: ['AI', 'Agents', 'Risk', 'Comply'],
  rightTitle: 'DigiTwin Agents',
  agents: [
    { name: 'Operations Sentinel', desc: 'Real-time port & terminal operations', status: 'RUNNING', icon: Bot, progress: 72 },
    { name: 'Evacuation Planner', desc: 'Optimise container evacuation & resource allocation', status: 'RUNNING', icon: CalendarClock, progress: 58 },
    { name: 'Capacity Analyst', desc: 'Terminal, rail and truck capacity assessment', status: 'IDLE', icon: BarChart3, progress: 12 },
    { name: 'Disruption Analyst', desc: 'Assess impact of delays and generate alternatives', status: 'IDLE', icon: AlertTriangle, progress: 8 },
  ],
  cotTabs: ['Reasoning', 'Actions', 'Decision', 'Execution'],
  askPlaceholder: 'Ask DigiTwin…',
  mapVariant: 'twin',
  corridorLabel: 'Mumbai – Delhi DFC',
};

export const TwinDashboard: React.FC = () => {
  const [params] = useSearchParams();
  const [d, setD] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const runParam = params.get('run');
    const req = runParam
      ? fetch(`${API_BASE}/api/v2/runs/${runParam}`).then((r) => (r.ok ? r.json() : null))
      : fetch(`${API_BASE}/api/v2/twin/simulate`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(DEFAULT_PAYLOAD),
        }).then((r) => (r.ok ? r.json() : null));
    req.then((res) => setD(res?.dashboard || null)).catch(() => setD(null)).finally(() => setLoading(false));
  }, [params]);

  const kpis = (d?.kpis || PLACEHOLDER_KPIS).map((k: any, i: number) => ({ ...k, icon: KPI_ICONS[i] }));
  const aStatus: 'RUNNING' | 'DONE' | 'IDLE' = loading ? 'RUNNING' : (d ? 'DONE' : 'IDLE');
  const agents = BASE.agents.map((a) => ({ ...a, status: aStatus, progress: aStatus === 'DONE' ? 100 : aStatus === 'RUNNING' ? 55 : 8 }));
  const cfg: DashboardConfig = {
    ...BASE,
    agents,
    kpis,
    dataClass: d ? (d.data_class || 'heuristic_estimate') : 'illustrative',
    runId: d?.run_id,
    runAt: d?.created_at,
    reviewStatus: d?.review?.status,
    cotText: d?.reasoning || 'Running the evacuation simulation for JNPA → Dadri over the 72-hour window…',
    leftPanel: <LeftPanel live={d?.live} />,
    bottomCharts: <Bottom d={d} loading={loading} />,
  };
  return <ProductDashboard cfg={cfg} />;
};
export default TwinDashboard;
