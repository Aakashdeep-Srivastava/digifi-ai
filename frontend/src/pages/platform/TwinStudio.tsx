import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutGrid, Layers, Map, Container, Building2, Truck, TrainFront, TriangleAlert,
  Users, FileText, Anchor, MapPin, Calendar, Package, Boxes, Route as RouteIcon,
  CalendarClock, Play, Loader2, ChevronRight, PanelLeft, Check,
} from 'lucide-react';
import { PlatformNav } from '../../components/platform/PlatformNav';
import { ObservedBaseline } from '../../components/platform/ObservedBaseline';
import { usePersistedState } from '../../components/platform/LayoutToggle';

const BRAND = 'linear-gradient(110deg, #642DF5 0%, #315CEB 58%, #06B6D4 100%)';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const SIDEBAR = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'scenario', label: 'Scenario Studio', icon: Layers },
  { id: 'map', label: 'Operations Map', icon: Map },
  { id: 'containers', label: 'Containers', icon: Container },
  { id: 'capacity', label: 'Terminal Capacity', icon: Building2 },
  { id: 'fleet', label: 'Truck & Fleet', icon: Truck },
  { id: 'rail', label: 'Rail Evacuation', icon: TrainFront },
  { id: 'disruptions', label: 'Disruptions', icon: TriangleAlert },
  { id: 'agents', label: 'Agent Intelligence', icon: Users },
  { id: 'reports', label: 'Reports', icon: FileText },
];

const PORTS = ['JNPA (Mumbai)', 'Mundra', 'Chennai', 'Visakhapatnam', 'Kandla (Deendayal)', 'Pipavav'];
const DESTS = ['Dadri ICD (NCR)', 'Tughlakabad ICD', 'Ludhiana ICD', 'Nagpur MMLP', 'Ahmedabad (Sabarmati)'];
const WINDOWS = ['Next 24 Hours', 'Next 48 Hours', 'Next 72 Hours', 'Next 7 Days'];
const CARGO = ['Container (Import)', 'Container (Export)', 'Reefer', 'Bulk / Break-bulk'];

const WHATIF = [
  { id: 'rail_evac', title: 'Increase Rail Evacuation', hint: '+20% rail capacity, add rake', icon: TrainFront },
  { id: 'terminal_congestion', title: 'Terminal Congestion', hint: '-30% yard capacity', icon: Layers },
  { id: 'road_disruption', title: 'Road Disruption', hint: 'Highway closure / delay', icon: TriangleAlert },
  { id: 'truck_shortage', title: 'Truck Shortage', hint: '-25% available trucks', icon: Building2 },
];

const OBJECTIVES = [
  { id: 'max_teu', label: 'Maximise container evacuation (TEU)' },
  { id: 'min_dwell', label: 'Minimise dwell time' },
  { id: 'rail_cutoff', label: 'Ensure rail connection (cut-off compliance)' },
  { id: 'min_cost', label: 'Minimise cost' },
  { id: 'capacity_limits', label: 'Maintain terminal capacity limits' },
];

const OUTPUTS = [
  { title: 'Evacuation Plan', hint: '(sequence & slots)', icon: CalendarClock },
  { title: 'Resource Allocation', hint: '(trucks, rakes, gates)', icon: Truck },
  { title: 'Route & Mode Mix', hint: '(road / rail / multimodal)', icon: RouteIcon },
  { title: 'Risk & Bottlenecks', hint: '(missed handoff, congestion)', icon: TriangleAlert },
];

const StepBadge: React.FC<{ n: number; children: React.ReactNode; icon?: React.ReactNode }> = ({ n, children, icon }) => (
  <div className="flex items-center gap-2.5 mb-5">
    <span className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-sm font-bold" style={{ background: '#5B3DF5' }}>{n}</span>
    {icon}
    <span className="font-bold text-[#172033] text-[1.05rem]">{children}</span>
  </div>
);

const Select: React.FC<{ icon: React.ReactNode; value: string; onChange: (v: string) => void; options: string[]; label: string; labelIcon: React.ReactNode }> = ({ icon, value, onChange, options, label, labelIcon }) => (
  <div>
    <div className="flex items-center gap-2 mb-2 text-[#64748B] text-sm font-medium">{labelIcon}{label}</div>
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none">{icon}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full h-[50px] pl-10 pr-10 rounded-xl border border-[#E2E8F0] bg-white text-[#172033] font-medium appearance-none cursor-pointer outline-none focus:border-[#5B3DF5] transition-colors">
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <svg className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2.5"><path d="M6 9l6 6 6-6" /></svg>
    </div>
  </div>
);

export const TwinStudio: React.FC = () => {
  const [navOpen, setNavOpen] = usePersistedState<boolean>('digifi:twin:nav', true);
  const [section, setSection] = useState('scenario');
  const [port, setPort] = useState(PORTS[0]);
  const [dest, setDest] = useState(DESTS[0]);
  const [win, setWin] = useState(WINDOWS[2]);
  const [cargo, setCargo] = useState(CARGO[0]);
  const [whatif, setWhatif] = useState<string[]>(['rail_evac']);
  const [objectives, setObjectives] = useState<string[]>(['max_teu', 'min_dwell']);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const navigate = useNavigate();

  const toggle = (arr: string[], set: (v: string[]) => void, id: string) =>
    set(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

  const run = async () => {
    setRunning(true); setResult(null);
    const payload = { port, destination: dest, planning_window: win, cargo_type: cargo, scenarios: whatif, objectives };
    try {
      const r = await fetch(`${API_BASE}/api/v2/twin/simulate`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      if (r.ok) {
        const data = await r.json();
        if (data?.run_id) { navigate(`/twin?run=${data.run_id}`); return; }
        setResult(data);
      } else { setResult(fallback(payload)); }
    } catch { setResult(fallback(payload)); }
    finally { setRunning(false); }
  };

  return (
    <div className="min-h-screen" style={{ background: '#F8FAFC' }}>
      <PlatformNav />
      <div className="flex">
        {/* Sidebar (collapsible) */}
        <aside className={`hidden lg:block shrink-0 border-r border-[#EEF0F6] bg-white/80 backdrop-blur-xl min-h-[calc(100vh-64px)] py-4 sticky top-16 self-start transition-all duration-200 ${navOpen ? 'w-64 px-3' : 'w-16 px-2'}`}>
          <button onClick={() => setNavOpen(!navOpen)} aria-label="Toggle sidebar" aria-pressed={navOpen}
            className={`h-9 rounded-xl flex items-center text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#5B3DF5] transition-colors mb-2 ${navOpen ? 'w-full px-3 gap-2' : 'w-full justify-center'}`}>
            <PanelLeft className="w-5 h-5 shrink-0" strokeWidth={1.8} />
            {navOpen && <span className="text-xs font-semibold">Collapse</span>}
          </button>
          {SIDEBAR.map((s) => {
            const on = section === s.id;
            return (
              <button key={s.id} onClick={() => setSection(s.id)} title={s.label} aria-current={on ? 'page' : undefined}
                className={`relative w-full flex items-center rounded-xl text-[0.95rem] font-medium mb-0.5 ${navOpen ? 'gap-3 px-3.5 py-2.5' : 'justify-center py-2.5'} ${on ? '' : 'hover:bg-[#F3F1FB]'}`}
                style={on ? { background: '#EDE9FE', color: '#4325C7', fontWeight: 600 } : { color: '#64748B' }}>
                {on && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full" style={{ background: BRAND }} />}
                <s.icon className="w-[18px] h-[18px] shrink-0" strokeWidth={on ? 2.1 : 1.8} /> {navOpen && s.label}
              </button>
            );
          })}
        </aside>

        {/* Main */}
        <main className="flex-1 min-w-0 px-6 md:px-10 py-8">
          <div className="flex items-center gap-2 text-sm font-semibold mb-2">
            <span style={{ color: '#5B3DF5' }}>DigiTwin</span><span className="text-[#CBD5E1]">/</span><span className="text-[#64748B]">{SIDEBAR.find(s => s.id === section)?.label}</span>
          </div>

          <div className="mb-5"><ObservedBaseline product="twin" defaultOpen={false} /></div>

          {section !== 'scenario' ? (
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-12 text-center mt-4">
              <h2 className="text-2xl font-bold text-[#172033] mb-2">{SIDEBAR.find(s => s.id === section)?.label}</h2>
              <p className="text-[#64748B]">This operational module is part of the DigiTwin build. Start from <button onClick={() => setSection('scenario')} className="font-semibold" style={{ color: '#5B3DF5' }}>Scenario Studio</button> to run an evacuation simulation.</p>
            </div>
          ) : (
            <>
              <div className="relative overflow-hidden rounded-3xl mb-6">
                <div className="flex items-start justify-between gap-6 flex-wrap">
                  <div className="max-w-2xl">
                    <h1 className="text-[2.1rem] leading-[1.08] font-extrabold text-[#172033] tracking-tight mb-3">Port-Hinterland Evacuation Scenario</h1>
                    <p className="text-[#64748B] text-[1.02rem] leading-relaxed">Simulate and optimise evacuation of import/export containers from port to inland destinations using road, rail and multimodal coordination.</p>
                  </div>
                  <span className="px-4 py-2 rounded-full text-[13px] font-semibold text-white shrink-0" style={{ background: BRAND }}>DigiTwin · Multimodal Logistics</span>
                </div>
              </div>

              {/* Steps 1 + 2 */}
              <div className="grid lg:grid-cols-2 gap-6 mb-6">
                <section className="rounded-3xl border border-[#E2E8F0] bg-white p-7">
                  <StepBadge n={1}>Operational Context</StepBadge>
                  <div className="grid sm:grid-cols-2 gap-5">
                    <Select label="Port" labelIcon={<Anchor className="w-4 h-4" />} icon={<Anchor className="w-[18px] h-[18px]" />} value={port} onChange={setPort} options={PORTS} />
                    <Select label="Destination (ICD / CFS / Terminal)" labelIcon={<MapPin className="w-4 h-4" />} icon={<Building2 className="w-[18px] h-[18px]" />} value={dest} onChange={setDest} options={DESTS} />
                    <Select label="Planning Window" labelIcon={<Calendar className="w-4 h-4" />} icon={<CalendarClock className="w-[18px] h-[18px]" />} value={win} onChange={setWin} options={WINDOWS} />
                    <Select label="Cargo Type" labelIcon={<Package className="w-4 h-4" />} icon={<Boxes className="w-[18px] h-[18px]" />} value={cargo} onChange={setCargo} options={CARGO} />
                  </div>
                </section>

                <section className="rounded-3xl border border-[#E2E8F0] bg-white p-7">
                  <StepBadge n={2}>Select What-If Scenario</StepBadge>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {WHATIF.map((w) => {
                      const on = whatif.includes(w.id);
                      return (
                        <button key={w.id} onClick={() => toggle(whatif, setWhatif, w.id)} className="text-left p-4 rounded-2xl border transition-all"
                          style={on ? { borderColor: '#5B3DF5', background: '#F7F5FF' } : { borderColor: '#E2E8F0', background: '#fff' }}>
                          <div className="flex items-start justify-between mb-2">
                            <w.icon className="w-6 h-6 text-[#5B3DF5]" strokeWidth={1.7} />
                            <span className="w-5 h-5 rounded-md flex items-center justify-center text-[11px]" style={on ? { background: '#5B3DF5', color: '#fff' } : { border: '1.5px solid #CBD5E1' }}>{on && <Check className="w-3 h-3" strokeWidth={3} />}</span>
                          </div>
                          <div className="font-semibold text-[#172033] text-[0.95rem] leading-snug">{w.title}</div>
                          <div className="text-[#94A3B8] text-xs mt-0.5">{w.hint}</div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Steps 3 + 4 */}
              <div className="grid lg:grid-cols-2 gap-6">
                <section className="rounded-3xl border border-[#E2E8F0] bg-white p-7">
                  <StepBadge n={3}>Optimisation Objective</StepBadge>
                  <div className="space-y-3">
                    {OBJECTIVES.map((o) => {
                      const on = objectives.includes(o.id);
                      return (
                        <button key={o.id} onClick={() => toggle(objectives, setObjectives, o.id)} className="w-full flex items-center gap-3 text-left">
                          <span className="w-5 h-5 rounded-md flex items-center justify-center text-[11px] shrink-0" style={on ? { background: '#5B3DF5', color: '#fff' } : { border: '1.5px solid #CBD5E1' }}>{on && <Check className="w-3 h-3" strokeWidth={3} />}</span>
                          <span className="font-medium" style={{ color: on ? '#172033' : '#64748B' }}>{o.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="rounded-3xl border border-[#E2E8F0] bg-white p-7">
                  <StepBadge n={4} icon={<Boxes className="w-[18px] h-[18px] text-[#5B3DF5]" />}>Expected Outputs</StepBadge>
                  <div className="grid grid-cols-2 gap-4">
                    {OUTPUTS.map((o) => (
                      <div key={o.title} className="p-4 rounded-2xl border border-[#E2E8F0] text-center">
                        <o.icon className="w-7 h-7 text-[#5B3DF5] mx-auto mb-2" strokeWidth={1.6} />
                        <div className="font-semibold text-[#172033] text-sm">{o.title}</div>
                        <div className="text-[#94A3B8] text-xs mt-0.5">{o.hint}</div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <div className="flex justify-center my-9">
                <button onClick={run} disabled={running}
                  className="inline-flex items-center gap-3 px-10 h-[58px] rounded-2xl text-white font-semibold text-[1.05rem] disabled:opacity-70 transition-transform hover:-translate-y-0.5"
                  style={{ background: BRAND, boxShadow: '0 10px 30px rgba(91,61,245,0.30)' }}>
                  {running ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
                  {running ? 'Running DigiTwin Simulation…' : 'Run DigiTwin Simulation'}
                </button>
              </div>

              {result && <TwinResults result={result} port={port} dest={dest} win={win} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

function fallback(p: any) {
  const railBoost = p.scenarios.includes('rail_evac');
  return {
    source: 'indicative',
    teu_evacuated: railBoost ? 4820 : 3960,
    dwell_days: railBoost ? 2.6 : 3.8,
    rail_rakes: railBoost ? 9 : 6,
    trucks: p.scenarios.includes('truck_shortage') ? 210 : 280,
    rail_cutoff_met: railBoost ? '96%' : '81%',
    missed_handoff_risk: railBoost ? 'Low' : 'Medium',
    plan: [
      'Prioritise reefer + export-cutoff boxes to first 2 rakes (00:00–06:00)',
      'Stagger gate slots to hold yard utilisation under 85%',
      'Divert 25% road leg to Dadri via DFC to beat highway congestion window',
    ],
    bottlenecks: ['Yard congestion at peak 14:00–18:00', 'Rake turnaround at ICD unloading'],
    summary: 'Indicative baseline (backend offline): adding a rake and lifting rail evacuation clears more TEU within the 72-hour window, cuts dwell time, and improves rail cut-off compliance for export-bound containers.',
  };
}

const Stat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="p-5 rounded-2xl border border-[#E2E8F0] bg-white">
    <div className="text-[#64748B] text-xs font-semibold uppercase tracking-wide mb-2">{label}</div>
    <div className="text-[#172033] text-2xl font-extrabold">{value}</div>
  </div>
);

const TwinResults: React.FC<{ result: any; port: string; dest: string; win: string }> = ({ result, port, dest, win }) => (
  <section className="rounded-3xl border border-[#E2E8F0] bg-white p-8 md:p-10 mb-6">
    <div className="flex items-center gap-2 mb-1">
      <Layers className="w-5 h-5 text-[#5B3DF5]" />
      <h2 className="text-xl font-bold text-[#172033]">Evacuation Plan Results</h2>
      {result.source === 'indicative' && <span className="ml-2 px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ background: '#FEF3E2', color: '#E99A20' }}>Indicative</span>}
    </div>
    <div className="flex items-center gap-2 text-[#64748B] text-sm mb-6">
      <span className="font-medium text-[#172033]">{port}</span><ChevronRight className="w-4 h-4" /><span className="font-medium text-[#172033]">{dest}</span>
      <span className="mx-2">·</span><span>{win}</span>
    </div>
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      <Stat label="TEU evacuated" value={`${result.teu_evacuated ?? '—'}`} />
      <Stat label="Avg dwell" value={`${result.dwell_days ?? '—'} days`} />
      <Stat label="Rail rakes" value={`${result.rail_rakes ?? '—'}`} />
      <Stat label="Trucks" value={`${result.trucks ?? '—'}`} />
      <Stat label="Cut-off met" value={`${result.rail_cutoff_met ?? '—'}`} />
    </div>
    <div className="grid md:grid-cols-3 gap-5">
      <div className="md:col-span-2 p-5 rounded-2xl" style={{ background: '#F7F5FF', border: '1px solid #E9E3FF' }}>
        <div className="font-semibold text-[#4325C7] mb-2">Recommended evacuation sequence</div>
        <ul className="space-y-2">
          {(result.plan || []).map((s: string, i: number) => (
            <li key={i} className="text-[#334155] text-[0.95rem] flex gap-2"><span className="font-bold" style={{ color: '#5B3DF5' }}>{i + 1}.</span>{s}</li>
          ))}
        </ul>
        {result.summary && <p className="text-[#64748B] text-sm mt-3 pt-3 border-t border-[#E9E3FF] whitespace-pre-line">{result.summary}</p>}
      </div>
      <div className="p-5 rounded-2xl border border-[#E2E8F0]">
        <div className="font-semibold text-[#172033] mb-2 flex items-center gap-2"><TriangleAlert className="w-4 h-4 text-[#E99A20]" /> Risk & bottlenecks</div>
        <ul className="space-y-2">
          {(result.bottlenecks || []).map((b: string, i: number) => (
            <li key={i} className="text-[#64748B] text-sm flex gap-2"><span className="text-[#E99A20]">•</span>{b}</li>
          ))}
        </ul>
        <div className="mt-3 pt-3 border-t border-[#E2E8F0] text-sm"><span className="text-[#64748B]">Missed-handoff risk: </span><span className="font-semibold text-[#172033]">{result.missed_handoff_risk ?? '—'}</span></div>
      </div>
    </div>
    <p className="text-[#94A3B8] text-xs mt-6">Outputs are model estimates for review and human approval — not an automated operational action. Synthetic baselines are labelled.</p>
  </section>
);

export default TwinStudio;
