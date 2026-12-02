import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin, Ship, Building2, Search, Calendar, Layers, TrainFront, Truck, Waves,
  TriangleAlert, BarChart3, Leaf, Play, Loader2, ArrowRight, CheckCircle2, AlertCircle,
  XCircle, Route, Package, SlidersHorizontal, Gauge, ChevronDown, PanelRightClose, PanelRightOpen, Check,
} from 'lucide-react';
import { PlatformNav } from '../../components/platform/PlatformNav';
import { ObservedBaseline } from '../../components/platform/ObservedBaseline';
import { LayoutToggle, usePersistedState, type Orientation } from '../../components/platform/LayoutToggle';

const BRAND = 'linear-gradient(110deg, #642DF5 0%, #315CEB 58%, #06B6D4 100%)';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

type Facility = {
  id: string; name: string; entity_type: string; state: string;
  lat: number; lon: number; status: string; source: string; note?: string;
};
type Check = { id: string; label: string; status: 'pass' | 'warn' | 'fail'; detail: string };
type Conn = { any_path: boolean; modes: Record<string, { connected: boolean; length_km: number | null }> } | null;

const COMMODITIES = [
  'Containerised goods', 'POL / petroleum', 'Coal', 'Iron ore', 'Cement',
  'Fertiliser', 'Foodgrains', 'Automobiles', 'Steel', 'Chemicals', 'Other',
];
const MODES = [
  { id: 'road', label: 'Road', icon: Truck },
  { id: 'rail', label: 'Rail', icon: TrainFront },
  { id: 'waterway', label: 'Inland Waterway', icon: Waves },
];
const num = (v: any) => (v === '' || v == null ? undefined : Number(v));

// ---------------------------------------------------------------- small UI atoms
const SectionHead: React.FC<{ n: string; title: string; sub: string; icon: React.ReactNode }> = ({ n, title, sub, icon }) => (
  <div className="flex items-center gap-3 mb-6">
    <span className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ background: BRAND }}>{n}</span>
    <div>
      <div className="flex items-center gap-2 text-[#172033] font-bold text-lg leading-tight">{icon}{title}</div>
      <div className="text-[#64748B] text-sm">{sub}</div>
    </div>
  </div>
);

const Lbl: React.FC<{ children: React.ReactNode; hint?: string }> = ({ children, hint }) => (
  <div className="text-[#334155] text-[13px] font-semibold mb-1.5 flex items-center gap-1.5">
    {children}{hint && <span className="text-[#94A3B8] font-normal">· {hint}</span>}
  </div>
);

const Input: React.FC<{ value: any; onChange: (v: string) => void; placeholder?: string; type?: string }> = ({ value, onChange, placeholder, type }) => (
  <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} type={type || 'text'}
    className="w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] bg-white text-[#172033] font-medium text-sm outline-none focus:border-[#5B3DF5] transition-colors placeholder:text-[#94A3B8]" />
);

const Sel: React.FC<{ value: string; onChange: (v: string) => void; options: (string | { v: string; l: string })[] }> = ({ value, onChange, options }) => (
  <div className="relative">
    <select value={value} onChange={(e) => onChange(e.target.value)}
      className="w-full h-11 pl-3.5 pr-9 rounded-xl border border-[#E2E8F0] bg-white text-[#172033] font-medium text-sm appearance-none cursor-pointer outline-none focus:border-[#5B3DF5] transition-colors">
      {options.map((o) => typeof o === 'string'
        ? <option key={o} value={o}>{o}</option>
        : <option key={o.v} value={o.v}>{o.l}</option>)}
    </select>
    <ChevronDown className="w-4 h-4 text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
  </div>
);

const STATUS_COLOR: Record<string, { bg: string; fg: string }> = {
  Operational: { bg: '#DCFCE7', fg: '#16A36A' },
  'Partially Operational': { bg: '#FEF3E2', fg: '#E99A20' },
  'Project / Proposed': { bg: '#EDE9FE', fg: '#6425F5' },
};

// ---------------------------------------------------------------- facility picker
const FacilityPicker: React.FC<{
  facilities: Facility[]; value: string; onChange: (id: string) => void; icon: React.ReactNode;
}> = ({ facilities, value, onChange, icon }) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const sel = facilities.find((f) => f.id === value);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return facilities.filter((f) => !ql || (f.name + ' ' + f.state + ' ' + f.entity_type).toLowerCase().includes(ql));
  }, [facilities, q]);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)}
        className="w-full h-[52px] px-3.5 rounded-xl border border-[#E2E8F0] bg-white flex items-center gap-2.5 text-left outline-none focus:border-[#5B3DF5] transition-colors hover:border-[#C7D2FE]">
        <span className="text-[#5B3DF5] shrink-0">{icon}</span>
        <span className="min-w-0 flex-1">
          {sel ? (
            <>
              <span className="block text-[#172033] font-semibold text-sm truncate">{sel.name}</span>
              <span className="block text-[#94A3B8] text-xs truncate">{sel.entity_type} · {sel.state}</span>
            </>
          ) : <span className="text-[#94A3B8] text-sm">Search the freight registry…</span>}
        </span>
        <ChevronDown className={`w-4 h-4 text-[#94A3B8] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="menu-enter absolute left-0 right-0 top-full mt-2 rounded-2xl border border-[#E2E8F0] bg-white shadow-xl z-50 overflow-hidden">
          <div className="p-2 border-b border-[#F1F5F9] flex items-center gap-2">
            <Search className="w-4 h-4 text-[#94A3B8]" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Port, ICD, MMLP, cluster, state…"
              className="w-full text-sm outline-none text-[#172033] placeholder:text-[#94A3B8]" />
          </div>
          <div className="max-h-[300px] overflow-y-auto p-1.5">
            {filtered.length === 0 && <div className="px-3 py-4 text-sm text-[#94A3B8]">No facility matches.</div>}
            {filtered.map((f) => {
              const sc = STATUS_COLOR[f.status] || STATUS_COLOR['Project / Proposed'];
              return (
                <button key={f.id} onClick={() => { onChange(f.id); setOpen(false); setQ(''); }}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-[#F8F7FC] transition-colors flex items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block text-[#172033] font-semibold text-sm truncate">{f.name}</span>
                    <span className="block text-[#94A3B8] text-xs truncate">{f.entity_type} · {f.state}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0" style={{ background: sc.bg, color: sc.fg }}>{f.status}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------- connectivity badge
const ConnBadge: React.FC<{ conn: Conn; modes: string[] }> = ({ conn, modes }) => {
  if (!conn) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 mt-3">
      <span className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5"><Route className="w-4 h-4 text-[#5B3DF5]" /> Modelled connectivity:</span>
      {MODES.map((m) => {
        const c = conn.modes[m.id];
        const on = c?.connected;
        return (
          <span key={m.id} className="px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1"
            style={on ? { background: '#DCFCE7', color: '#16A36A' } : { background: '#F1F5F9', color: '#94A3B8' }}>
            <m.icon className="w-3.5 h-3.5" />
            {m.label.replace('Inland ', '')} {on ? `· ${c!.length_km} km` : '· no path'}
          </span>
        );
      })}
      {!conn.any_path && <span className="text-[11px] font-semibold text-[#DC4545]">No modelled path — pick connected facilities.</span>}
    </div>
  );
};

// ---------------------------------------------------------------- config sub-cards
const ConfigCard: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode }> = ({ title, icon, children }) => (
  <div className="rounded-2xl border border-[#E2E8F0] p-4">
    <div className="flex items-center gap-2 text-[#172033] font-bold text-sm mb-3">{icon}{title}</div>
    <div className="grid grid-cols-2 gap-3">{children}</div>
  </div>
);

// ---------------------------------------------------------------- main
export const FreightStudio: React.FC = () => {
  const navigate = useNavigate();
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [presets, setPresets] = useState<any[]>([]);
  const [originId, setOriginId] = useState('JNPA');
  const [destId, setDestId] = useState('DADRI');
  const [modes, setModes] = useState<string[]>(['road', 'rail']);

  const [demand, setDemand] = useState({ commodity: 'Containerised goods', unit: 'TEU', annual_volume: '', baseline_year: '2024-25', growth_pct: '6', data_source: '', confidence: 'assumed' });
  const [road, setRoad] = useState({ fleet_size: '', vehicle_category: 'HCV', payload_tonnes: '', fuel_type: 'Diesel', avg_speed_kmph: '', utilisation_pct: '', cost_per_km_inr: '' });
  const [rail, setRail] = useState({ rake_capacity_teu: '', num_rakes: '', frequency_per_day: '', network_capacity_pct: '', terminal_handling_hrs: '' });
  const [water, setWater] = useState({ waterway: '', vessel_capacity_teu: '', terminal_available: 'no', navigability: 'seasonal' });
  const [model, setModel] = useState({ baseline_year: '2024-25', forecast_horizon: '2035', generation_model: 'econ-weighted', distribution_model: 'gravity-ipf', mode_choice_model: 'binary-logit', assignment_method: 'dijkstra-shortest-path', calibration_dataset: '', assumptions: '' });
  const [iv, setIv] = useState({ truck_fleet_delta_pct: '', rail_capacity_delta_pct: '', logistics_park_facility: '', disruption_link: '', commodity_demand_delta_pct: '', evaluate_sustainability: true });

  const [validation, setValidation] = useState<{ ok: boolean; checks: Check[]; connectivity: Conn } | null>(null);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [readyOpen, setReadyOpen] = usePersistedState<boolean>('digifi:freight:ready', true);
  const [resOrient, setResOrient] = usePersistedState<Orientation>('digifi:freight:resOrient', 'horizontal');

  // registry + presets
  useEffect(() => {
    fetch(`${API_BASE}/api/v2/freight/facilities`).then((r) => r.json()).then((d) => setFacilities(d.facilities || [])).catch(() => {});
    fetch(`${API_BASE}/api/v2/freight/presets`).then((r) => r.json()).then((d) => setPresets(d.presets || [])).catch(() => {});
  }, []);

  const buildReq = () => ({
    origin_id: originId, destination_id: destId,
    origin: facilities.find((f) => f.id === originId)?.name || originId,
    destination: facilities.find((f) => f.id === destId)?.name || destId,
    modes, horizon: model.forecast_horizon,
    demand: { ...demand, annual_volume: num(demand.annual_volume), growth_pct: num(demand.growth_pct) },
    road: modes.includes('road') ? { ...road, fleet_size: num(road.fleet_size), payload_tonnes: num(road.payload_tonnes), avg_speed_kmph: num(road.avg_speed_kmph), utilisation_pct: num(road.utilisation_pct), cost_per_km_inr: num(road.cost_per_km_inr) } : undefined,
    rail: modes.includes('rail') ? { ...rail, rake_capacity_teu: num(rail.rake_capacity_teu), num_rakes: num(rail.num_rakes), frequency_per_day: num(rail.frequency_per_day), network_capacity_pct: num(rail.network_capacity_pct), terminal_handling_hrs: num(rail.terminal_handling_hrs) } : undefined,
    waterway: modes.includes('waterway') ? { ...water, vessel_capacity_teu: num(water.vessel_capacity_teu), terminal_available: water.terminal_available === 'yes' } : undefined,
    model: { ...model, calibration_dataset: model.calibration_dataset || undefined },
    interventions: { ...iv, truck_fleet_delta_pct: num(iv.truck_fleet_delta_pct), rail_capacity_delta_pct: num(iv.rail_capacity_delta_pct), commodity_demand_delta_pct: num(iv.commodity_demand_delta_pct), logistics_park_facility: iv.logistics_park_facility || undefined, disruption_link: iv.disruption_link || undefined },
  });

  // debounced validation
  const reqJson = JSON.stringify(buildReq());
  useEffect(() => {
    const t = setTimeout(() => {
      fetch(`${API_BASE}/api/v2/freight/validate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: reqJson })
        .then((r) => r.json()).then(setValidation).catch(() => setValidation(null));
    }, 350);
    return () => clearTimeout(t);
  }, [reqJson]);

  const conn = validation?.connectivity || null;
  const applyPreset = (p: any) => {
    setOriginId(p.origin); setDestId(p.destination);
    const avail = p.connectivity ? MODES.filter((m) => p.connectivity.modes[m.id]?.connected).map((m) => m.id) : ['road', 'rail'];
    setModes(avail.length ? avail : ['road']);
    setResult(null);
  };
  const toggleMode = (id: string) => setModes((m) => m.includes(id) ? m.filter((x) => x !== id) : [...m, id]);

  const run = async () => {
    setRunning(true); setResult(null);
    try {
      const r = await fetch(`${API_BASE}/api/v2/freight/simulate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(buildReq()) });
      const data = await r.json();
      setResult(data);
    } catch {
      setResult({ ok: false, error: 'Backend unreachable.' });
    } finally { setRunning(false); }
  };

  const otherFacilities = facilities;
  const canRun = validation?.ok && !running;

  return (
    <div className="min-h-screen" style={{ background: '#F8FAFC' }}>
      <PlatformNav />
      <main className="max-w-[1180px] mx-auto px-6 py-8">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white px-9 py-8 mb-6">
          <div className="absolute inset-0 opacity-60" style={{ background: 'radial-gradient(1200px 300px at 85% -40%, rgba(91,61,245,0.10), transparent)' }} />
          <div className="relative flex items-start justify-between gap-6 flex-wrap">
            <div className="max-w-2xl">
              <span className="inline-block px-3.5 py-1.5 rounded-full text-[13px] font-semibold mb-3" style={{ background: '#EDE9FE', color: '#4325C7' }}>Freight Intelligence · Model Input Studio</span>
              <h1 className="text-[2.05rem] leading-[1.08] font-extrabold text-[#172033] tracking-tight mb-2">Freight Scenario Studio</h1>
              <p className="text-[#64748B] leading-relaxed max-w-xl">Configure a multimodal freight model over India's export corridors — facilities, demand, transport resources, model and interventions. Values are illustrative and uncalibrated until data is ingested.</p>
            </div>
            <div className="hidden lg:flex items-end gap-3 pt-4">
              <TrainFront className="w-12 h-12" strokeWidth={1.2} style={{ color: '#7C5CF6' }} />
              <Truck className="w-14 h-14" strokeWidth={1.2} style={{ color: '#3B82F6' }} />
              <Ship className="w-16 h-16" strokeWidth={1.2} style={{ color: '#06B6D4' }} />
            </div>
          </div>
        </section>

        <div className="mb-6"><ObservedBaseline product="freight" defaultOpen={false} /></div>

        <div className={`grid gap-6 items-start ${readyOpen ? 'lg:grid-cols-[1fr_320px]' : 'lg:grid-cols-[1fr_48px]'}`}>
          {/* LEFT — the form */}
          <div className="space-y-6">
            {/* 01 — Study corridor */}
            <section className="rounded-3xl border border-[#E2E8F0] bg-white p-7">
              <SectionHead n="01" title="Study corridor" sub="Pick facilities from the Indian freight registry or a preset" icon={<MapPin className="w-[18px] h-[18px] text-[#5B3DF5]" />} />
              <div className="flex flex-wrap gap-2 mb-5">
                {presets.map((p) => (
                  <button key={p.id} onClick={() => applyPreset(p)}
                    className="px-3 py-1.5 rounded-full border border-[#E2E8F0] text-[13px] font-semibold text-[#334155] hover:border-[#5B3DF5] hover:text-[#5B3DF5] transition-colors">
                    {p.name}
                  </button>
                ))}
              </div>
              <div className="grid md:grid-cols-2 gap-5">
                <div><Lbl>Origin facility</Lbl><FacilityPicker facilities={facilities} value={originId} onChange={setOriginId} icon={<Ship className="w-[18px] h-[18px]" />} /></div>
                <div><Lbl>Destination facility</Lbl><FacilityPicker facilities={facilities} value={destId} onChange={setDestId} icon={<Building2 className="w-[18px] h-[18px]" />} /></div>
              </div>
              <ConnBadge conn={conn} modes={modes} />
              <p className="text-[#94A3B8] text-xs mt-3">A corridor preset is a proposed study area, not a claim that a direct operational service exists. The model verifies network connectivity before running.</p>
            </section>

            {/* 02 — Freight demand */}
            <section className="rounded-3xl border border-[#E2E8F0] bg-white p-7">
              <SectionHead n="02" title="Freight demand" sub="What moves, how much, and how confident the figure is" icon={<Package className="w-[18px] h-[18px] text-[#5B3DF5]" />} />
              <div className="grid md:grid-cols-3 gap-4">
                <div><Lbl>Commodity</Lbl><Sel value={demand.commodity} onChange={(v) => setDemand({ ...demand, commodity: v })} options={COMMODITIES} /></div>
                <div><Lbl>Measurement unit</Lbl><Sel value={demand.unit} onChange={(v) => setDemand({ ...demand, unit: v })} options={['TEU', 'tonnes']} /></div>
                <div><Lbl hint="per year">Annual freight volume</Lbl><Input value={demand.annual_volume} onChange={(v) => setDemand({ ...demand, annual_volume: v })} placeholder={`e.g. 500000 ${demand.unit}`} type="number" /></div>
                <div><Lbl>Baseline year</Lbl><Sel value={demand.baseline_year} onChange={(v) => setDemand({ ...demand, baseline_year: v })} options={['2022-23', '2023-24', '2024-25']} /></div>
                <div><Lbl hint="% / yr">Demand growth</Lbl><Input value={demand.growth_pct} onChange={(v) => setDemand({ ...demand, growth_pct: v })} placeholder="e.g. 6" type="number" /></div>
                <div><Lbl>Confidence</Lbl><Sel value={demand.confidence} onChange={(v) => setDemand({ ...demand, confidence: v })} options={[{ v: 'observed', l: 'Observed' }, { v: 'estimated', l: 'Estimated' }, { v: 'assumed', l: 'Assumed' }]} /></div>
                <div className="md:col-span-3"><Lbl hint="required">Data source / provenance</Lbl><Input value={demand.data_source} onChange={(v) => setDemand({ ...demand, data_source: v })} placeholder="e.g. Port throughput report, internal estimate, illustrative assumption" /></div>
              </div>
            </section>

            {/* 03 — Transport configuration */}
            <section className="rounded-3xl border border-[#E2E8F0] bg-white p-7">
              <SectionHead n="03" title="Transport configuration" sub="Configure only the modes your network supports" icon={<SlidersHorizontal className="w-[18px] h-[18px] text-[#5B3DF5]" />} />
              <div className="flex flex-wrap gap-3 mb-5">
                {MODES.map((m) => {
                  const pathOk = !conn || conn.modes[m.id]?.connected;
                  const on = modes.includes(m.id);
                  return (
                    <button key={m.id} disabled={!pathOk && !on} onClick={() => toggleMode(m.id)}
                      className="flex items-center gap-2.5 px-4 h-[48px] rounded-xl border font-semibold transition-all disabled:opacity-45 disabled:cursor-not-allowed"
                      style={on ? { borderColor: '#5B3DF5', background: '#F3F0FF', color: '#4325C7' } : { borderColor: '#E2E8F0', background: '#fff', color: '#64748B' }}>
                      <span className="w-5 h-5 rounded-md flex items-center justify-center" style={on ? { background: '#5B3DF5', color: '#fff' } : { border: '1.5px solid #CBD5E1' }}>{on && <Check className="w-3 h-3" strokeWidth={3} />}</span>
                      <m.icon className="w-[18px] h-[18px]" /> {m.label}
                      {!pathOk && <span className="text-[10px] text-[#94A3B8]">no path</span>}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-4">
                {modes.includes('road') && (
                  <ConfigCard title="Road fleet" icon={<Truck className="w-4 h-4 text-[#5B3DF5]" />}>
                    <div><Lbl>Fleet size</Lbl><Input value={road.fleet_size} onChange={(v) => setRoad({ ...road, fleet_size: v })} placeholder="trucks" type="number" /></div>
                    <div><Lbl>Vehicle category</Lbl><Sel value={road.vehicle_category} onChange={(v) => setRoad({ ...road, vehicle_category: v })} options={['LCV', 'HCV', 'Multi-axle']} /></div>
                    <div><Lbl hint="tonnes">Payload / truck</Lbl><Input value={road.payload_tonnes} onChange={(v) => setRoad({ ...road, payload_tonnes: v })} placeholder="e.g. 20" type="number" /></div>
                    <div><Lbl>Fuel type</Lbl><Sel value={road.fuel_type} onChange={(v) => setRoad({ ...road, fuel_type: v })} options={['Diesel', 'CNG', 'EV']} /></div>
                    <div><Lbl hint="km/h">Average speed</Lbl><Input value={road.avg_speed_kmph} onChange={(v) => setRoad({ ...road, avg_speed_kmph: v })} placeholder="e.g. 40" type="number" /></div>
                    <div><Lbl hint="%">Utilisation</Lbl><Input value={road.utilisation_pct} onChange={(v) => setRoad({ ...road, utilisation_pct: v })} placeholder="e.g. 70" type="number" /></div>
                    <div><Lbl hint="₹/km">Operating cost</Lbl><Input value={road.cost_per_km_inr} onChange={(v) => setRoad({ ...road, cost_per_km_inr: v })} placeholder="e.g. 45" type="number" /></div>
                  </ConfigCard>
                )}
                {modes.includes('rail') && (
                  <ConfigCard title="Rail freight" icon={<TrainFront className="w-4 h-4 text-[#5B3DF5]" />}>
                    <div><Lbl hint="TEU">Rake capacity</Lbl><Input value={rail.rake_capacity_teu} onChange={(v) => setRail({ ...rail, rake_capacity_teu: v })} placeholder="e.g. 90" type="number" /></div>
                    <div><Lbl>Number of rakes</Lbl><Input value={rail.num_rakes} onChange={(v) => setRail({ ...rail, num_rakes: v })} placeholder="e.g. 6" type="number" /></div>
                    <div><Lbl hint="/day">Frequency</Lbl><Input value={rail.frequency_per_day} onChange={(v) => setRail({ ...rail, frequency_per_day: v })} placeholder="e.g. 2" type="number" /></div>
                    <div><Lbl hint="%">Network capacity</Lbl><Input value={rail.network_capacity_pct} onChange={(v) => setRail({ ...rail, network_capacity_pct: v })} placeholder="available" type="number" /></div>
                    <div><Lbl hint="hrs">Terminal handling</Lbl><Input value={rail.terminal_handling_hrs} onChange={(v) => setRail({ ...rail, terminal_handling_hrs: v })} placeholder="e.g. 6" type="number" /></div>
                  </ConfigCard>
                )}
                {modes.includes('waterway') && (
                  <ConfigCard title="Inland waterway" icon={<Waves className="w-4 h-4 text-[#5B3DF5]" />}>
                    <div><Lbl>Connected waterway</Lbl><Input value={water.waterway} onChange={(v) => setWater({ ...water, waterway: v })} placeholder="e.g. NW-1" /></div>
                    <div><Lbl hint="TEU">Vessel capacity</Lbl><Input value={water.vessel_capacity_teu} onChange={(v) => setWater({ ...water, vessel_capacity_teu: v })} placeholder="e.g. 150" type="number" /></div>
                    <div><Lbl>Terminal available</Lbl><Sel value={water.terminal_available} onChange={(v) => setWater({ ...water, terminal_available: v })} options={[{ v: 'yes', l: 'Yes' }, { v: 'no', l: 'No' }]} /></div>
                    <div><Lbl>Navigability</Lbl><Sel value={water.navigability} onChange={(v) => setWater({ ...water, navigability: v })} options={[{ v: 'year-round', l: 'Year-round' }, { v: 'seasonal', l: 'Seasonal' }, { v: 'constrained', l: 'Constrained' }]} /></div>
                  </ConfigCard>
                )}
              </div>
            </section>

            {/* 04 — Model configuration */}
            <section className="rounded-3xl border border-[#E2E8F0] bg-white p-7">
              <SectionHead n="04" title="Model configuration" sub="The four-step model and its calibration basis" icon={<Gauge className="w-[18px] h-[18px] text-[#5B3DF5]" />} />
              <div className="grid md:grid-cols-3 gap-4">
                <div><Lbl>Baseline year</Lbl><Sel value={model.baseline_year} onChange={(v) => setModel({ ...model, baseline_year: v })} options={['2022-23', '2023-24', '2024-25']} /></div>
                <div><Lbl>Forecast horizon</Lbl><Sel value={model.forecast_horizon} onChange={(v) => setModel({ ...model, forecast_horizon: v })} options={['2030', '2035', '2047']} /></div>
                <div><Lbl>Freight generation</Lbl><Sel value={model.generation_model} onChange={(v) => setModel({ ...model, generation_model: v })} options={[{ v: 'econ-weighted', l: 'Economic-weighted' }, { v: 'trip-rate', l: 'Trip-rate' }]} /></div>
                <div><Lbl>OD distribution</Lbl><Sel value={model.distribution_model} onChange={(v) => setModel({ ...model, distribution_model: v })} options={[{ v: 'gravity-ipf', l: 'Gravity (IPF / Furness)' }, { v: 'growth-factor', l: 'Growth factor' }]} /></div>
                <div><Lbl>Mode choice</Lbl><Sel value={model.mode_choice_model} onChange={(v) => setModel({ ...model, mode_choice_model: v })} options={[{ v: 'binary-logit', l: 'Binary logit' }, { v: 'multinomial-logit', l: 'Multinomial logit' }]} /></div>
                <div><Lbl>Assignment</Lbl><Sel value={model.assignment_method} onChange={(v) => setModel({ ...model, assignment_method: v })} options={[{ v: 'dijkstra-shortest-path', l: 'Shortest path (Dijkstra)' }, { v: 'capacity-restraint', l: 'Capacity restraint' }]} /></div>
                <div><Lbl>Calibration dataset</Lbl><Sel value={model.calibration_dataset} onChange={(v) => setModel({ ...model, calibration_dataset: v })} options={[{ v: '', l: 'None ingested (uncalibrated)' }, { v: 'ulip', l: 'ULIP (pending access)' }, { v: 'ldb', l: 'LDB (pending access)' }]} /></div>
                <div className="md:col-span-2"><Lbl>Model assumptions</Lbl><Input value={model.assumptions} onChange={(v) => setModel({ ...model, assumptions: v })} placeholder="Short note on key assumptions" /></div>
              </div>
            </section>

            {/* 05 — Scenario interventions */}
            <section className="rounded-3xl border border-[#E2E8F0] bg-white p-7">
              <SectionHead n="05" title="Scenario interventions" sub="Configure the economic / infrastructure / policy change to simulate" icon={<Layers className="w-[18px] h-[18px] text-[#5B3DF5]" />} />
              <div className="grid md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[#E2E8F0] p-4"><Lbl hint="%">Increase truck fleet capacity</Lbl><Input value={iv.truck_fleet_delta_pct} onChange={(v) => setIv({ ...iv, truck_fleet_delta_pct: v })} placeholder="e.g. 15" type="number" /></div>
                <div className="rounded-2xl border border-[#E2E8F0] p-4"><Lbl hint="%">Increase rail capacity</Lbl><Input value={iv.rail_capacity_delta_pct} onChange={(v) => setIv({ ...iv, rail_capacity_delta_pct: v })} placeholder="e.g. 20" type="number" /></div>
                <div className="rounded-2xl border border-[#E2E8F0] p-4"><Lbl>Add logistics park (facility)</Lbl><Sel value={iv.logistics_park_facility} onChange={(v) => setIv({ ...iv, logistics_park_facility: v })} options={[{ v: '', l: '— none —' }, ...otherFacilities.filter((f) => f.entity_type === 'MMLP' || f.entity_type === 'ICD').map((f) => ({ v: f.id, l: f.name }))]} /></div>
                <div className="rounded-2xl border border-[#E2E8F0] p-4"><Lbl>Simulate disruption (link)</Lbl><Sel value={iv.disruption_link} onChange={(v) => setIv({ ...iv, disruption_link: v })} options={[{ v: '', l: '— none —' }, { v: `${originId}|${destId}`, l: 'Primary corridor link' }]} /></div>
                <div className="rounded-2xl border border-[#E2E8F0] p-4"><Lbl hint="%">Change commodity demand</Lbl><Input value={iv.commodity_demand_delta_pct} onChange={(v) => setIv({ ...iv, commodity_demand_delta_pct: v })} placeholder="e.g. +15" type="number" /></div>
                <label className="rounded-2xl border p-4 flex items-center justify-between cursor-pointer transition-colors" style={iv.evaluate_sustainability ? { borderColor: '#5B3DF5', background: '#F7F5FF' } : { borderColor: '#E2E8F0' }}>
                  <span className="flex items-center gap-2 text-[#334155] font-semibold text-sm"><Leaf className="w-4 h-4 text-[#16A36A]" /> Evaluate sustainability & emissions</span>
                  <input type="checkbox" checked={iv.evaluate_sustainability} onChange={(e) => setIv({ ...iv, evaluate_sustainability: e.target.checked })} className="w-5 h-5 accent-[#5B3DF5]" />
                </label>
              </div>
            </section>
          </div>

          {/* RIGHT — model readiness (sticky, collapsible) */}
          {!readyOpen ? (
            <aside className="hidden lg:flex lg:sticky lg:top-6 flex-col items-center w-12 rounded-3xl border border-[#E2E8F0] bg-white py-4">
              <button onClick={() => setReadyOpen(true)} title="Show model readiness"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#5B3DF5] transition-colors">
                <PanelRightOpen className="w-5 h-5" strokeWidth={1.8} />
              </button>
              <div className="mt-3 text-[11px] font-semibold text-[#94A3B8] [writing-mode:vertical-rl] rotate-180 tracking-wide">Model readiness</div>
              {validation && <span className="mt-3 w-2.5 h-2.5 rounded-full" style={{ background: validation.ok ? '#16A36A' : '#E99A20' }} title={validation.ok ? 'Ready' : 'Not validated'} />}
            </aside>
          ) : (
          <aside className="lg:sticky lg:top-6 space-y-4">
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2 text-[#172033] font-bold"><Gauge className="w-[18px] h-[18px] text-[#5B3DF5]" /> Model readiness</div>
                <button onClick={() => setReadyOpen(false)} title="Collapse"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#5B3DF5] transition-colors">
                  <PanelRightClose className="w-[18px] h-[18px]" strokeWidth={1.8} />
                </button>
              </div>
              <p className="text-[#64748B] text-sm mb-4">Validate source data, connectivity, units and parameters before execution.</p>
              {!validation && <div className="text-[#94A3B8] text-sm">Checking inputs…</div>}
              {validation && (
                <div className="space-y-2 mb-4">
                  {validation.checks.map((c) => {
                    const cfg = c.status === 'pass' ? { Icon: CheckCircle2, color: '#16A36A' } : c.status === 'warn' ? { Icon: AlertCircle, color: '#E99A20' } : { Icon: XCircle, color: '#DC4545' };
                    return (
                      <div key={c.id} className="flex gap-2.5">
                        <cfg.Icon className="w-4 h-4 mt-0.5 shrink-0" style={{ color: cfg.color }} />
                        <div className="min-w-0">
                          <div className="text-[#172033] text-[13px] font-semibold">{c.label}</div>
                          {c.detail && <div className="text-[#94A3B8] text-xs leading-snug">{c.detail}</div>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="rounded-xl px-3 py-2 mb-4 text-xs font-semibold flex items-center gap-2"
                style={validation?.ok ? { background: '#DCFCE7', color: '#16A36A' } : { background: '#FEF3E2', color: '#E99A20' }}>
                {validation?.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                {validation?.ok ? 'Validated — ready to run' : 'Not yet validated'}
              </div>
              <button onClick={run} disabled={!canRun}
                className="w-full inline-flex items-center justify-center gap-2.5 h-[52px] rounded-2xl text-white font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-transform hover:enabled:-translate-y-0.5"
                style={{ background: BRAND, boxShadow: '0 10px 30px rgba(91,61,245,0.30)' }}>
                {running ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
                {running ? 'Running Freight Model…' : 'Run Freight Model'}
              </button>
              <p className="text-[#94A3B8] text-[11px] mt-3 leading-snug">Conceptual interface. Values and controls are illustrative, not live model data. Mathematical modelling runs in the deterministic Python engine.</p>
            </div>
          </aside>
          )}
        </div>

        {result && <FreightResults result={result} orientation={resOrient} setOrientation={setResOrient} />}
      </main>
    </div>
  );
};

// ---------------------------------------------------------------- results
const Stat: React.FC<{ label: string; value: string; delta?: string | null; good?: boolean }> = ({ label, value, delta, good }) => (
  <div className="p-5 rounded-2xl border border-[#E2E8F0] bg-white">
    <div className="text-[#64748B] text-xs font-semibold uppercase tracking-wide mb-2">{label}</div>
    <div className="text-[#172033] text-2xl font-extrabold">{value}</div>
    {delta && <div className="text-xs font-semibold mt-1" style={{ color: good ? '#16A36A' : '#DC4545' }}>{delta}</div>}
  </div>
);

const FreightResults: React.FC<{ result: any; orientation: Orientation; setOrientation: (o: Orientation) => void }> = ({ result, orientation, setOrientation }) => {
  const navigate = useNavigate();
  // Honest data gap — validation failed, no fabricated result returned.
  if (result.ok === false && result.data_class === 'input_gap') {
    return (
      <section className="rounded-3xl border border-[#F5D08A] bg-[#FFFBF2] p-8 mt-6">
        <div className="flex items-center gap-2 mb-3"><AlertCircle className="w-5 h-5 text-[#E99A20]" /><h2 className="text-lg font-bold text-[#172033]">Input gap — model not run</h2></div>
        <p className="text-[#64748B] text-sm mb-4">The model did not run because required inputs are missing or invalid. No result is manufactured.</p>
        <ul className="space-y-1.5">
          {(result.validation?.checks || []).filter((c: Check) => c.status === 'fail').map((c: Check) => (
            <li key={c.id} className="text-[#334155] text-sm flex gap-2"><XCircle className="w-4 h-4 text-[#DC4545] mt-0.5 shrink-0" />{c.label}: <span className="text-[#64748B]">{c.detail}</span></li>
          ))}
        </ul>
      </section>
    );
  }
  if (result.error || !result.studio) {
    return (
      <section className="rounded-3xl border border-[#E2E8F0] bg-white p-8 mt-6">
        <div className="text-[#64748B] text-sm">{result.error || 'No model output returned.'}</div>
      </section>
    );
  }
  const s = result.studio;
  const ms = s.mode_share || {};
  return (
    <section className="rounded-3xl border border-[#E2E8F0] bg-white p-8 mt-6">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-1">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[#5B3DF5]" />
          <h2 className="text-xl font-bold text-[#172033]">Model output</h2>
          <span className="ml-1 px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ background: '#EDE9FE', color: '#6425F5' }}>{result.data_class === 'modelled' ? 'Modelled' : 'Heuristic'}</span>
        </div>
        <div className="flex items-center gap-2">
          <LayoutToggle value={orientation} onChange={setOrientation} />
          {result.run_id && (
            <button onClick={() => navigate(`/freight?run=${result.run_id}`)} className="inline-flex items-center gap-2 px-4 h-10 rounded-xl text-sm font-semibold" style={{ background: '#EDE9FE', color: '#4325C7' }}>
              Open in dashboard <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
      <p className="text-[#94A3B8] text-xs mb-6">{s.uncertainty_note}</p>

      <div className={`grid gap-4 mb-6 ${orientation === 'vertical' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2 md:grid-cols-4'}`}>
        <Stat label="Baseline flow" value={`${s.baseline_flow_mt} MT`} />
        <Stat label="Scenario flow" value={`${s.scenario_flow_mt} MT`} delta={s.flow_delta_pct} good />
        <Stat label="Transport cost" value={`₹${Number(s.transport_cost_per_teu_inr || 0).toLocaleString('en-IN')}/TEU`} />
        <Stat label="Travel time" value={`${s.travel_time_days} days`} />
        <Stat label="Emissions" value={`${s.emissions_mtco2e} MtCO₂e`} delta={s.emissions_delta_pct} good={(s.emissions_delta_pct || '').startsWith('-')} />
        <Stat label="Truck utilisation" value={s.truck_utilisation_pct != null ? `${s.truck_utilisation_pct}%` : '—'} />
        <Stat label="Road share" value={`${ms.road ?? '—'}%`} />
        <Stat label="Rail share" value={`${ms.rail ?? '—'}%`} delta={ms.rail >= 40 ? '▲ modal shift' : undefined} good={ms.rail >= 40} />
      </div>

      <div className={`grid gap-5 mb-5 ${orientation === 'vertical' ? 'grid-cols-1' : 'md:grid-cols-2'}`}>
        <div className="p-5 rounded-2xl border border-[#E2E8F0]">
          <div className="font-bold text-[#172033] mb-3">Network link utilisation <span className="text-[#94A3B8] font-medium text-xs">(relative corridor load)</span></div>
          {(s.link_utilisation || []).map((l: any) => (
            <div key={l.link} className="mb-3">
              <div className="flex justify-between text-sm mb-1"><span className="text-[#334155]">{l.link}</span><span className="font-semibold text-[#172033]">{l.mt} MT</span></div>
              <div className="h-2 rounded-full bg-[#EEF1F6] overflow-hidden"><div className="h-full rounded-full" style={{ width: `${l.utilisation_pct}%`, background: 'linear-gradient(90deg,#642DF5,#06B6D4)' }} /></div>
            </div>
          ))}
          {s.truck_utilisation_pct == null && <p className="text-[#94A3B8] text-xs mt-2">Truck utilisation: {s.truck_utilisation_basis}</p>}
        </div>
        <div className="p-5 rounded-2xl border border-[#E2E8F0]">
          <div className="font-bold text-[#172033] mb-3 flex items-center gap-2"><TriangleAlert className="w-4 h-4 text-[#E99A20]" /> Bottlenecks</div>
          <ul className="space-y-2">
            {(s.bottlenecks || []).map((b: string, i: number) => (
              <li key={i} className="text-[#64748B] text-sm flex gap-2"><span className="text-[#E99A20]">•</span>{b}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className={`grid gap-5 ${orientation === 'vertical' ? 'grid-cols-1' : 'md:grid-cols-3'}`}>
        <div className={`p-5 rounded-2xl overflow-x-auto ${orientation === 'vertical' ? '' : 'md:col-span-2'}`} style={{ background: '#F7F5FF', border: '1px solid #E9E3FF' }}>
          <div className="font-semibold text-[#4325C7] mb-3">Sensitivity (baseline → scenario)</div>
          <table className="w-full text-sm">
            <thead><tr className="text-[#94A3B8] text-xs"><th className="text-left font-semibold pb-2">Lever</th><th className="text-right font-semibold pb-2">Baseline</th><th className="text-right font-semibold pb-2">Scenario</th><th className="text-right font-semibold pb-2">Δ</th></tr></thead>
            <tbody>
              {(s.sensitivity || []).map((r: any) => (
                <tr key={r.lever} className="border-t border-[#E9E3FF]">
                  <td className="py-2 text-[#334155]">{r.lever}</td>
                  <td className="py-2 text-right text-[#64748B]">{r.baseline}</td>
                  <td className="py-2 text-right font-semibold text-[#172033]">{r.scenario}</td>
                  <td className="py-2 text-right font-bold" style={{ color: (r.delta || '').startsWith('-') ? '#16A36A' : '#4325C7' }}>{r.delta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-5 rounded-2xl border border-[#E2E8F0]">
          <div className="font-semibold text-[#172033] mb-2">Analyst summary</div>
          <p className="text-[#334155] leading-relaxed text-sm whitespace-pre-line">{result.summary || '—'}</p>
        </div>
      </div>
      <p className="text-[#94A3B8] text-xs mt-6">Outputs are deterministic model estimates for review — not an operational or investment decision. Parameters are illustrative/uncalibrated and labelled as such.</p>
    </section>
  );
};

export default FreightStudio;
