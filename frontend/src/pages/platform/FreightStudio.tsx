import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin, Ship, Building2, Share2, Calendar, Layers, TrainFront, Truck, Waves,
  TriangleAlert, BarChart3, Leaf, Play, Loader2, ArrowRight,
} from 'lucide-react';
import { PlatformNav } from '../../components/platform/PlatformNav';

const BRAND = 'linear-gradient(110deg, #642DF5 0%, #315CEB 58%, #06B6D4 100%)';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const PORTS = [
  'Mumbai (JNPA)', 'Mundra', 'Chennai', 'Visakhapatnam',
  'Kandla (Deendayal)', 'Cochin', 'Kolkata (Haldia)', 'Pipavav',
];
const DESTINATIONS = [
  'Dadri (NCR)', 'Tughlakabad ICD', 'Ludhiana ICD', 'Bengaluru (Whitefield)',
  'Ahmedabad (Sabarmati)', 'Jaipur (Kanakpura)', 'Nagpur MMLP', 'Hyderabad',
];

const MODES = [
  { id: 'road', label: 'Road', icon: Truck },
  { id: 'rail', label: 'Rail', icon: TrainFront },
  { id: 'waterway', label: 'Inland Waterway', icon: Waves },
];

const SCENARIOS = [
  { id: 'rail_capacity', title: 'Increase Rail Capacity', hint: 'e.g. +20% on DFC section', icon: TrainFront },
  { id: 'logistics_park', title: 'Add Logistics Park', hint: 'Include a new MMLP / ICD', icon: Building2 },
  { id: 'disruption', title: 'Simulate Disruption', hint: 'e.g. highway closure, delay', icon: TriangleAlert },
  { id: 'demand', title: 'Change Freight Demand', hint: 'e.g. +15% exports by 2030', icon: BarChart3 },
  { id: 'sustainability', title: 'Evaluate Sustainability', hint: 'Compare cost, time & emissions', icon: Leaf },
];

const Field: React.FC<{ label: string; sub: string; icon: React.ReactNode; children: React.ReactNode }> = ({ label, sub, icon, children }) => (
  <div className="min-w-0">
    <div className="flex items-center gap-2 mb-2 text-[#172033]">
      <span className="text-[#5B3DF5]">{icon}</span>
      <span className="font-semibold">{label}</span>
      <span className="text-[#64748B] font-normal text-sm">{sub}</span>
    </div>
    {children}
  </div>
);

const Select: React.FC<{ icon: React.ReactNode; value: string; onChange: (v: string) => void; options: string[] }> = ({ icon, value, onChange, options }) => (
  <div className="relative">
    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none">{icon}</span>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full h-[52px] pl-10 pr-10 rounded-xl border border-[#E2E8F0] bg-white text-[#172033] font-medium appearance-none cursor-pointer outline-none focus:border-[#5B3DF5] transition-colors"
    >
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
    <svg className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2.5"><path d="M6 9l6 6 6-6" /></svg>
  </div>
);

export const FreightStudio: React.FC = () => {
  const [origin, setOrigin] = useState(PORTS[0]);
  const [destination, setDestination] = useState(DESTINATIONS[0]);
  const [modes, setModes] = useState<string[]>(['rail']);
  const [horizon, setHorizon] = useState('2030');
  const [scenarios, setScenarios] = useState<string[]>(['rail_capacity']);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const navigate = useNavigate();

  const toggle = (arr: string[], set: (v: string[]) => void, id: string) =>
    set(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

  const run = async () => {
    setRunning(true); setResult(null);
    const payload = { origin, destination, modes, horizon, scenarios };
    try {
      const r = await fetch(`${API_BASE}/api/v2/freight/simulate`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      if (r.ok) {
        const data = await r.json();
        // Persisted run → open the dashboard bound to this run id.
        if (data?.run_id) { navigate(`/freight?run=${data.run_id}`); return; }
        setResult(data);
      } else {
        setResult({ error: 'Simulation service unavailable. Showing indicative baseline.', ...fallback(payload) });
      }
    } catch {
      setResult({ error: 'Backend unreachable. Showing indicative baseline.', ...fallback(payload) });
    } finally { setRunning(false); }
  };

  return (
    <div className="min-h-screen" style={{ background: '#F8FAFC' }}>
      <PlatformNav />
      <main className="max-w-[1500px] mx-auto px-6 py-8">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white px-10 py-9 mb-6">
          <div className="absolute inset-0 opacity-60" style={{ background: 'radial-gradient(1200px 300px at 85% -40%, rgba(91,61,245,0.10), transparent)' }} />
          <div className="relative flex items-start justify-between gap-6 flex-wrap">
            <div className="max-w-2xl">
              <span className="inline-block px-3.5 py-1.5 rounded-full text-[13px] font-semibold mb-4" style={{ background: '#EDE9FE', color: '#4325C7' }}>Freight Intelligence</span>
              <h1 className="text-[2.6rem] leading-[1.1] font-extrabold text-[#172033] tracking-tight mb-3">Freight Corridor Scenario Studio</h1>
              <p className="text-[#64748B] text-[1.05rem] leading-relaxed max-w-xl">
                Explore India's multimodal freight network and simulate infrastructure or logistics changes
                for export demand, capacity, cost and sustainability.
              </p>
            </div>
            <div className="hidden lg:flex items-end gap-3 pt-6 text-[#5B3DF5]">
              <TrainFront className="w-14 h-14" strokeWidth={1.2} style={{ color: '#7C5CF6' }} />
              <Truck className="w-16 h-16" strokeWidth={1.2} style={{ color: '#3B82F6' }} />
              <Ship className="w-20 h-20" strokeWidth={1.2} style={{ color: '#06B6D4' }} />
            </div>
          </div>
        </section>

        {/* Config card */}
        <section className="rounded-3xl border border-[#E2E8F0] bg-white p-8 md:p-10">
          <div className="grid md:grid-cols-2 gap-8 mb-8">
            <Field label="Origin" sub="(Zone / Port / Terminal)" icon={<MapPin className="w-[18px] h-[18px]" />}>
              <Select icon={<Ship className="w-[18px] h-[18px]" />} value={origin} onChange={setOrigin} options={PORTS} />
            </Field>
            <Field label="Destination" sub="(Zone / ICD / Market)" icon={<MapPin className="w-[18px] h-[18px]" />}>
              <Select icon={<Building2 className="w-[18px] h-[18px]" />} value={destination} onChange={setDestination} options={DESTINATIONS} />
            </Field>
          </div>

          <div className="grid md:grid-cols-2 gap-8 mb-8">
            <Field label="Transport Modes" sub="" icon={<Share2 className="w-[18px] h-[18px]" />}>
              <div className="flex flex-wrap gap-3">
                {MODES.map((m) => {
                  const on = modes.includes(m.id);
                  return (
                    <button key={m.id} onClick={() => toggle(modes, setModes, m.id)}
                      className="flex items-center gap-2.5 px-4 h-[52px] rounded-xl border font-semibold transition-all"
                      style={on ? { borderColor: '#5B3DF5', background: '#F3F0FF', color: '#4325C7' } : { borderColor: '#E2E8F0', background: '#fff', color: '#64748B' }}>
                      <span className="w-5 h-5 rounded-md flex items-center justify-center text-[11px]" style={on ? { background: '#5B3DF5', color: '#fff' } : { border: '1.5px solid #CBD5E1' }}>{on ? '✓' : ''}</span>
                      <m.icon className="w-[18px] h-[18px]" /> {m.label}
                    </button>
                  );
                })}
              </div>
            </Field>
            <Field label="Forecast Horizon" sub="" icon={<Calendar className="w-[18px] h-[18px]" />}>
              <div className="flex gap-3">
                {['2030', '2035', '2047'].map((y) => {
                  const on = horizon === y;
                  return (
                    <button key={y} onClick={() => setHorizon(y)}
                      className="flex-1 flex items-center justify-center gap-2.5 h-[52px] rounded-xl border font-semibold transition-all"
                      style={on ? { borderColor: '#5B3DF5', background: '#F3F0FF', color: '#4325C7' } : { borderColor: '#E2E8F0', background: '#fff', color: '#64748B' }}>
                      <span className="w-[18px] h-[18px] rounded-full flex items-center justify-center" style={{ border: on ? '5px solid #5B3DF5' : '2px solid #CBD5E1' }} />
                      {y}
                    </button>
                  );
                })}
              </div>
            </Field>
          </div>

          <div className="border-t border-[#E2E8F0] pt-7">
            <div className="flex items-center gap-2 text-[#172033] mb-1">
              <Layers className="w-[18px] h-[18px] text-[#5B3DF5]" />
              <span className="font-bold text-lg">Scenario Configuration</span>
            </div>
            <p className="text-[#64748B] text-sm mb-5">Select one or more changes to simulate and compare against the baseline.</p>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {SCENARIOS.map((s) => {
                const on = scenarios.includes(s.id);
                return (
                  <button key={s.id} onClick={() => toggle(scenarios, setScenarios, s.id)}
                    className="text-left p-4 rounded-2xl border transition-all"
                    style={on ? { borderColor: '#5B3DF5', background: '#F7F5FF' } : { borderColor: '#E2E8F0', background: '#fff' }}>
                    <div className="flex items-start justify-between mb-3">
                      <s.icon className="w-6 h-6 text-[#5B3DF5]" strokeWidth={1.7} />
                      <span className="w-5 h-5 rounded-md flex items-center justify-center text-[11px]" style={on ? { background: '#5B3DF5', color: '#fff' } : { border: '1.5px solid #CBD5E1' }}>{on ? '✓' : ''}</span>
                    </div>
                    <div className="font-semibold text-[#172033] text-[0.95rem] leading-snug mb-1">{s.title}</div>
                    <div className="text-[#94A3B8] text-xs leading-snug">{s.hint}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-center mt-9">
            <button onClick={run} disabled={running}
              className="inline-flex items-center gap-3 px-10 h-[58px] rounded-2xl text-white font-semibold text-[1.05rem] shadow-lg disabled:opacity-70 transition-transform hover:-translate-y-0.5"
              style={{ background: BRAND, boxShadow: '0 10px 30px rgba(91,61,245,0.30)' }}>
              {running ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
              {running ? 'Running Freight Simulation…' : 'Run Freight Simulation'}
            </button>
          </div>
        </section>

        {result && <FreightResults result={result} origin={origin} destination={destination} horizon={horizon} />}
      </main>
    </div>
  );
};

// --- Indicative baseline if backend is unreachable (clearly labelled) ---
function fallback(p: any) {
  const base = 100 + (p.scenarios.includes('demand') ? 15 : 0);
  return {
    source: 'indicative',
    demand_mtpa: (base * 1.8).toFixed(1),
    mode_split: { road: p.scenarios.includes('rail_capacity') ? 48 : 62, rail: p.scenarios.includes('rail_capacity') ? 44 : 30, waterway: 8 },
    cost_per_teu_inr: p.scenarios.includes('rail_capacity') ? 28400 : 34900,
    transit_days: p.scenarios.includes('rail_capacity') ? 3.1 : 4.4,
    co2_index: p.scenarios.includes('rail_capacity') ? 72 : 100,
    bottlenecks: ['Last-mile road congestion at NCR cluster', 'Rake availability on DFC western arm'],
    summary: 'Indicative baseline (backend offline): shifting export volume to rail on the Western DFC reduces cost per TEU and transit time while cutting corridor emissions.',
  };
}

const Stat: React.FC<{ label: string; value: string; delta?: string; good?: boolean }> = ({ label, value, delta, good }) => (
  <div className="p-5 rounded-2xl border border-[#E2E8F0] bg-white">
    <div className="text-[#64748B] text-xs font-semibold uppercase tracking-wide mb-2">{label}</div>
    <div className="text-[#172033] text-2xl font-extrabold">{value}</div>
    {delta && <div className="text-xs font-semibold mt-1" style={{ color: good ? '#16A36A' : '#DC4545' }}>{delta}</div>}
  </div>
);

const FreightResults: React.FC<{ result: any; origin: string; destination: string; horizon: string }> = ({ result, origin, destination, horizon }) => {
  const ms = result.mode_split || {};
  return (
    <section className="rounded-3xl border border-[#E2E8F0] bg-white p-8 md:p-10 mt-6">
      <div className="flex items-center gap-2 mb-1">
        <BarChart3 className="w-5 h-5 text-[#5B3DF5]" />
        <h2 className="text-xl font-bold text-[#172033]">Scenario Results</h2>
        {result.source === 'indicative' && <span className="ml-2 px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ background: '#FEF3E2', color: '#E99A20' }}>Indicative</span>}
      </div>
      <div className="flex items-center gap-2 text-[#64748B] text-sm mb-6">
        <span className="font-medium text-[#172033]">{origin}</span><ArrowRight className="w-4 h-4" /><span className="font-medium text-[#172033]">{destination}</span>
        <span className="mx-2">·</span><span>Export corridor · horizon {horizon}</span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <Stat label="Export demand" value={`${result.demand_mtpa ?? '—'} MTPA`} />
        <Stat label="Cost / TEU" value={`₹${Number(result.cost_per_teu_inr ?? 0).toLocaleString('en-IN')}`} delta={result.cost_per_teu_inr < 32000 ? '▼ vs baseline' : undefined} good />
        <Stat label="Transit time" value={`${result.transit_days ?? '—'} days`} delta={result.transit_days < 4 ? '▼ faster' : undefined} good />
        <Stat label="Rail share" value={`${ms.rail ?? '—'}%`} delta={ms.rail >= 40 ? '▲ modal shift' : undefined} good={ms.rail >= 40} />
        <Stat label="CO₂ index" value={`${result.co2_index ?? '—'}`} delta={result.co2_index < 100 ? '▼ lower' : undefined} good />
      </div>
      <div className="grid md:grid-cols-3 gap-5">
        <div className="md:col-span-2 p-5 rounded-2xl" style={{ background: '#F7F5FF', border: '1px solid #E9E3FF' }}>
          <div className="font-semibold text-[#4325C7] mb-2">Analyst summary</div>
          <p className="text-[#334155] leading-relaxed text-[0.95rem] whitespace-pre-line">{result.summary || 'No summary returned.'}</p>
        </div>
        <div className="p-5 rounded-2xl border border-[#E2E8F0]">
          <div className="font-semibold text-[#172033] mb-2 flex items-center gap-2"><TriangleAlert className="w-4 h-4 text-[#E99A20]" /> Bottlenecks</div>
          <ul className="space-y-2">
            {(result.bottlenecks || []).map((b: string, i: number) => (
              <li key={i} className="text-[#64748B] text-sm flex gap-2"><span className="text-[#E99A20]">•</span>{b}</li>
            ))}
          </ul>
        </div>
      </div>
      <p className="text-[#94A3B8] text-xs mt-6">Outputs are model estimates for review — not an operational or investment decision. Synthetic baselines are labelled.</p>
    </section>
  );
};

export default FreightStudio;
