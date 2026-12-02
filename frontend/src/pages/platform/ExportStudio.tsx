import React, { useState, useEffect, useMemo } from 'react';
import {
  Package, Ship, Building2, Globe, Truck, TrainFront, ArrowRight, Play, Loader2,
  TriangleAlert, Leaf, Clock, IndianRupee, FileCheck, Lightbulb, Anchor, MapPin, ChevronDown,
} from 'lucide-react';
import { AppShell } from '../../components/platform/AppShell';
import { IndiaMap, type RiskPoint } from './dashboard/IndiaMap';
import { downloadExportPlanPdf, downloadExportPlanCsv } from '../../components/platform/reports';
import { FileDown, Sheet } from 'lucide-react';

const BRAND = 'linear-gradient(110deg, #642DF5 0%, #315CEB 58%, #06B6D4 100%)';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

type Facility = { id: string; name: string; entity_type: string; state: string };
type Country = { name: string; iso: string; port_of_entry: string; region: string; sea_nm: number; sea_transit_days: number };

const COMMODITIES = [
  'Garments & textiles', 'Engineering goods', 'Auto components', 'Pharmaceuticals',
  'Chemicals', 'Agri & processed food', 'Gems & jewellery', 'Leather goods',
  'Handicrafts', 'Electronics', 'Containerised goods',
];
const SCENARIOS = [
  { id: '', label: 'Baseline' },
  { id: 'disruption', label: 'Road disruption' },
  { id: 'rail_capacity', label: 'Add rail capacity' },
  { id: 'port_congestion', label: 'Port congestion' },
];
const num = (v: any) => (v === '' || v == null ? undefined : Number(v));
const inr = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const Lbl: React.FC<{ children: React.ReactNode; hint?: string }> = ({ children, hint }) => (
  <div className="text-[#334155] text-[13px] font-semibold mb-1.5 flex items-center gap-1.5">{children}{hint && <span className="text-[#94A3B8] font-normal">· {hint}</span>}</div>
);
const Input: React.FC<{ value: any; onChange: (v: string) => void; placeholder?: string; type?: string }> = ({ value, onChange, placeholder, type }) => (
  <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} type={type || 'text'}
    className="w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] bg-white text-[#172033] font-medium text-sm outline-none focus:border-[#5B3DF5] placeholder:text-[#94A3B8]" />
);
const Sel: React.FC<{ value: string; onChange: (v: string) => void; children: React.ReactNode }> = ({ value, onChange, children }) => (
  <div className="relative">
    <select value={value} onChange={(e) => onChange(e.target.value)}
      className="w-full h-11 pl-3.5 pr-9 rounded-xl border border-[#E2E8F0] bg-white text-[#172033] font-medium text-sm appearance-none cursor-pointer outline-none focus:border-[#5B3DF5]">{children}</select>
    <ChevronDown className="w-4 h-4 text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
  </div>
);
const Stat: React.FC<{ label: string; value: string; icon: React.ReactNode }> = ({ label, value, icon }) => (
  <div className="p-4 rounded-2xl border border-[#E2E8F0] bg-white">
    <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-2.5" style={{ background: '#EDE9FE', color: '#5B3DF5' }}>{icon}</div>
    <div className="text-[#64748B] text-xs font-semibold uppercase tracking-wide mb-1">{label}</div>
    <div className="text-[#172033] text-lg font-extrabold">{value}</div>
  </div>
);

export const ExportStudio: React.FC = () => {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [originId, setOriginId] = useState('LUDHIANA');
  const [commodity, setCommodity] = useState('Garments & textiles');
  const [unit, setUnit] = useState('TEU');
  const [volume, setVolume] = useState('120');
  const [country, setCountry] = useState('United Arab Emirates');
  const [modes, setModes] = useState<string[]>(['road', 'rail']);
  const [scenario, setScenario] = useState('');
  const [running, setRunning] = useState(false);
  const [res, setRes] = useState<any>(null);

  useEffect(() => {
    fetch(`${API_BASE}/api/v2/freight/facilities`).then((r) => r.json())
      .then((d) => setFacilities((d.facilities || []).filter((f: Facility) => ['Industrial Cluster', 'Freight Zone', 'MMLP', 'ICD'].includes(f.entity_type)))).catch(() => {});
    fetch(`${API_BASE}/api/v2/freight/countries`).then((r) => r.json()).then((d) => setCountries(d.countries || [])).catch(() => {});
  }, []);

  const toggleMode = (m: string) => setModes((xs) => xs.includes(m) ? xs.filter((x) => x !== m) : [...xs, m]);

  const run = async () => {
    setRunning(true); setRes(null);
    try {
      const r = await fetch(`${API_BASE}/api/v2/freight/export`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ origin_id: originId, commodity, unit, volume: num(volume), destination_country: country, modes, scenarios: scenario ? [scenario] : [] }),
      });
      setRes(await r.json());
    } catch { setRes({ ok: false, error: 'Backend unreachable.' }); }
    finally { setRunning(false); }
  };

  const bp = res?.business_plan;
  const risks: RiskPoint[] = res?.risk_points || [];
  const modeIcon = (m: string) => m === 'rail' ? <TrainFront className="w-4 h-4" /> : m === 'sea' ? <Ship className="w-4 h-4" /> : m === 'port' ? <Anchor className="w-4 h-4" /> : <Truck className="w-4 h-4" />;

  return (
    <AppShell title="Export Journey">
      <main className="max-w-[1280px] mx-auto px-6 py-8">
        <section className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white px-8 py-7 mb-6">
          <div className="absolute inset-0 opacity-60" style={{ background: 'radial-gradient(1200px 300px at 85% -40%, rgba(91,61,245,0.10), transparent)' }} />
          <div className="relative flex items-start justify-between gap-6 flex-wrap">
            <div className="max-w-2xl">
              <span className="inline-block px-3.5 py-1.5 rounded-full text-[13px] font-semibold mb-3" style={{ background: '#EDE9FE', color: '#4325C7' }}>MSME → Port → World</span>
              <h1 className="text-[1.9rem] leading-[1.1] font-extrabold text-[#172033] tracking-tight mb-2">MSME Export Journey</h1>
              <p className="text-[#64748B] leading-relaxed">Pin an MSME exporter, pick a destination country, and get a routed freight plan — cost, transit, incoterms, corridor risks and a first-time exporter checklist. Inland ₹/tkm costs are government-sourced; sea rates/distances are illustrative.</p>
            </div>
            <div className="hidden lg:flex items-center gap-3 pt-3 text-[#5B3DF5]">
              <Building2 className="w-11 h-11" strokeWidth={1.2} style={{ color: '#7C5CF6' }} />
              <ArrowRight className="w-6 h-6 text-[#CBD5E1]" />
              <Ship className="w-12 h-12" strokeWidth={1.2} style={{ color: '#06B6D4' }} />
              <ArrowRight className="w-6 h-6 text-[#CBD5E1]" />
              <Globe className="w-11 h-11" strokeWidth={1.2} style={{ color: '#3B82F6' }} />
            </div>
          </div>
        </section>

        <div className="grid lg:grid-cols-[360px_1fr] gap-6 items-start">
          {/* Parameters */}
          <section className="rounded-3xl border border-[#E2E8F0] bg-white p-6 space-y-4 lg:sticky lg:top-20">
            <div className="font-bold text-[#172033] flex items-center gap-2"><Package className="w-[18px] h-[18px] text-[#5B3DF5]" /> Shipment parameters</div>
            <div><Lbl>MSME origin</Lbl><Sel value={originId} onChange={setOriginId}>{facilities.map((f) => <option key={f.id} value={f.id}>{f.name} · {f.state}</option>)}</Sel></div>
            <div><Lbl>Commodity</Lbl><Sel value={commodity} onChange={setCommodity}>{COMMODITIES.map((c) => <option key={c} value={c}>{c}</option>)}</Sel></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Lbl>Unit</Lbl><Sel value={unit} onChange={setUnit}><option value="TEU">TEU</option><option value="tonnes">tonnes</option></Sel></div>
              <div><Lbl hint="/yr">Volume</Lbl><Input value={volume} onChange={setVolume} type="number" placeholder="e.g. 120" /></div>
            </div>
            <div><Lbl>Destination country</Lbl><Sel value={country} onChange={setCountry}>{countries.map((c) => <option key={c.iso} value={c.name}>{c.name} — {c.port_of_entry}</option>)}</Sel></div>
            <div>
              <Lbl>Inland modes</Lbl>
              <div className="flex gap-2">
                {[{ id: 'road', i: <Truck className="w-4 h-4" /> }, { id: 'rail', i: <TrainFront className="w-4 h-4" /> }].map((m) => {
                  const on = modes.includes(m.id);
                  return <button key={m.id} onClick={() => toggleMode(m.id)} className="flex-1 flex items-center justify-center gap-2 h-10 rounded-xl border font-semibold text-sm capitalize" style={on ? { borderColor: '#5B3DF5', background: '#F3F0FF', color: '#4325C7' } : { borderColor: '#E2E8F0', color: '#64748B' }}>{m.i}{m.id}</button>;
                })}
              </div>
            </div>
            <div><Lbl>Scenario</Lbl><Sel value={scenario} onChange={setScenario}>{SCENARIOS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</Sel></div>
            <button onClick={run} disabled={running} className="w-full inline-flex items-center justify-center gap-2.5 h-[52px] rounded-2xl text-white font-semibold shadow-lg disabled:opacity-60 transition-transform hover:enabled:-translate-y-0.5" style={{ background: BRAND, boxShadow: '0 10px 30px rgba(91,61,245,0.30)' }}>
              {running ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}{running ? 'Building plan…' : 'Generate export plan'}
            </button>
          </section>

          {/* Output */}
          <section className="space-y-6">
            {!res && <div className="rounded-3xl border border-dashed border-[#D9CEFB] bg-[#FBFAFF] p-12 text-center text-[#64748B]"><Globe className="w-10 h-10 mx-auto mb-3 text-[#C7B6F6]" />Set the shipment and generate a routed export business plan.</div>}
            {res?.error && <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6 text-[#64748B]">{res.error}</div>}
            {bp && (
              <>
                {/* Journey ribbon */}
                <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5">
                  <div className="flex items-center gap-2 flex-wrap text-sm">
                    <span className="inline-flex items-center gap-2 px-3 py-2 rounded-xl font-semibold text-[#172033]" style={{ background: '#F3F0FF' }}><Building2 className="w-4 h-4 text-[#5B3DF5]" />{res.origin.name}</span>
                    <ArrowRight className="w-4 h-4 text-[#94A3B8]" />
                    <span className="inline-flex items-center gap-2 px-3 py-2 rounded-xl font-semibold text-[#172033]" style={{ background: '#F3F0FF' }}><Anchor className="w-4 h-4 text-[#5B3DF5]" />{res.gateway.name}</span>
                    <ArrowRight className="w-4 h-4 text-[#94A3B8]" />
                    <span className="inline-flex items-center gap-2 px-3 py-2 rounded-xl font-semibold text-white" style={{ background: BRAND }}><Globe className="w-4 h-4" />{res.destination.port_of_entry}, {res.destination.name}</span>
                    <div className="ml-auto flex items-center gap-2">
                      <button onClick={() => downloadExportPlanPdf(res)} className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl text-[13px] font-semibold" style={{ background: '#EDE9FE', color: '#4325C7' }}><FileDown className="w-4 h-4" /> PDF</button>
                      <button onClick={() => downloadExportPlanCsv(res)} className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl text-[13px] font-semibold border border-[#E2E8F0] text-[#334155] hover:border-[#C7D2FE]"><Sheet className="w-4 h-4" /> CSV</button>
                    </div>
                  </div>
                </div>

                {/* Summary stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Stat label="Cost / TEU" value={inr(bp.summary_metrics.cost_per_teu_inr)} icon={<IndianRupee className="w-5 h-5" />} />
                  <Stat label="Total cost" value={inr(bp.summary_metrics.total_cost_inr)} icon={<IndianRupee className="w-5 h-5" />} />
                  <Stat label="Transit" value={`${bp.summary_metrics.transit_days} days`} icon={<Clock className="w-5 h-5" />} />
                  <Stat label="Emissions" value={`${bp.summary_metrics.emissions_tco2e} tCO₂e`} icon={<Leaf className="w-5 h-5" />} />
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Route legs */}
                  <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 overflow-x-auto">
                    <div className="font-bold text-[#172033] mb-3">Route legs</div>
                    <table className="w-full text-sm">
                      <thead><tr className="text-[#94A3B8] text-xs"><th className="text-left font-semibold pb-2">Leg</th><th className="text-left font-semibold pb-2">Mode</th><th className="text-right font-semibold pb-2">Distance</th><th className="text-right font-semibold pb-2">Time</th><th className="text-right font-semibold pb-2">Cost</th></tr></thead>
                      <tbody>
                        {bp.legs.map((l: any) => (
                          <tr key={l.leg} className="border-t border-[#F1F5F9]">
                            <td className="py-2.5 text-[#334155]"><div className="font-semibold">{l.leg}</div><div className="text-[11px] text-[#94A3B8]">{l.from} → {l.to}</div></td>
                            <td className="py-2.5"><span className="inline-flex items-center gap-1.5 text-[#5B3DF5] capitalize">{modeIcon(l.mode)}{l.mode}</span></td>
                            <td className="py-2.5 text-right text-[#64748B]">{l.distance}</td>
                            <td className="py-2.5 text-right text-[#64748B]">{l.time}</td>
                            <td className="py-2.5 text-right font-semibold text-[#172033]">{inr(l.cost_inr)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {/* Cost breakdown + incoterm */}
                  <div className="space-y-4">
                    <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5">
                      <div className="font-bold text-[#172033] mb-3">Cost breakdown</div>
                      {bp.cost_breakdown.map((c: [string, number], i: number) => (
                        <div key={c[0]} className={`flex justify-between py-2 text-sm ${i === bp.cost_breakdown.length - 1 ? 'border-t border-[#E2E8F0] font-bold text-[#172033] mt-1 pt-3' : 'text-[#334155] border-b border-[#F8FAFC]'}`}><span>{c[0]}</span><span className="font-semibold">{inr(c[1])}</span></div>
                      ))}
                    </div>
                    <div className="rounded-2xl p-5" style={{ background: '#F7F5FF', border: '1px solid #E9E3FF' }}>
                      <div className="font-semibold text-[#4325C7] mb-1 flex items-center gap-2"><FileCheck className="w-4 h-4" /> Recommended incoterm · {bp.incoterm}</div>
                      <p className="text-[#334155] text-sm leading-relaxed">{bp.incoterm_note}</p>
                    </div>
                  </div>
                </div>

                {/* Risks + recommendations */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5">
                    <div className="font-bold text-[#172033] mb-3 flex items-center gap-2"><TriangleAlert className="w-4 h-4 text-[#E99A20]" /> Corridor risks</div>
                    {(bp.risks || []).length === 0 && <div className="text-[#94A3B8] text-sm">No elevated risks for this scenario.</div>}
                    {(bp.risks || []).map((r: any) => (
                      <div key={r.label} className="py-2.5 border-b border-[#F1F5F9] last:border-0">
                        <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full" style={{ background: r.severity === 'High' ? '#DC4545' : r.severity === 'Medium' ? '#E99A20' : '#16A36A' }} /><span className="font-semibold text-[#172033] text-sm">{r.label}</span><span className="text-[11px] font-bold ml-auto" style={{ color: r.severity === 'High' ? '#DC4545' : '#E99A20' }}>{r.severity}</span></div>
                        <div className="text-[#64748B] text-xs mt-1 pl-4">Mitigation: {r.mitigation}</div>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5">
                    <div className="font-bold text-[#172033] mb-3 flex items-center gap-2"><Lightbulb className="w-4 h-4 text-[#5B3DF5]" /> Recommendations</div>
                    <ul className="space-y-2">{(bp.recommendations || []).map((r: string, i: number) => <li key={i} className="text-[#334155] text-sm flex gap-2"><span className="text-[#5B3DF5] font-bold">{i + 1}.</span>{r}</li>)}</ul>
                  </div>
                </div>

                {/* Compliance + narrative */}
                <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5">
                  <div className="font-bold text-[#172033] mb-3 flex items-center gap-2"><FileCheck className="w-4 h-4 text-[#16A36A]" /> Export compliance checklist</div>
                  <div className="flex flex-wrap gap-2 mb-4">{(bp.compliance || []).map((c: string) => <span key={c} className="px-3 py-1.5 rounded-full text-xs font-semibold" style={{ background: '#DCFCE7', color: '#16A36A' }}>{c}</span>)}</div>
                  {bp.narrative && <div className="rounded-2xl p-4" style={{ background: '#F8F7FC' }}><div className="font-semibold text-[#4325C7] mb-1.5 text-sm">Export plan — analyst note</div><p className="text-[#334155] text-sm leading-relaxed whitespace-pre-line">{bp.narrative}</p></div>}
                  <p className="text-[#94A3B8] text-[11px] mt-3">{bp.notes}</p>
                </div>

                {/* Inland corridor map with risks */}
                <div className="rounded-3xl border border-[#E2E8F0] overflow-hidden h-[460px]">
                  <IndiaMap variant="freight" corridorLabel={`${res.origin.name} → ${res.gateway.name}`} risks={risks} />
                </div>
              </>
            )}
          </section>
        </div>
      </main>
    </AppShell>
  );
};

export default ExportStudio;
