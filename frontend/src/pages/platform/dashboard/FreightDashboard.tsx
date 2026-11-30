import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin, Calendar, Clock, Boxes, BarChart3, Share2, Layers, IndianRupee, Leaf, Truck,
  CheckCircle2, Loader2, Circle,
} from 'lucide-react';
import { ProductDashboard, DashboardConfig } from './ProductDashboard';

const PIPELINE = [
  { label: 'Freight Generation & Attraction', state: 'done' },
  { label: 'OD Distribution', state: 'done' },
  { label: 'Mode Choice', state: 'done' },
  { label: 'Network Assignment', state: 'running' },
  { label: 'Validation', state: 'pending' },
];

const SetupRow: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({ icon, label, value }) => (
  <div className="mb-3.5">
    <div className="flex items-center gap-2 text-[#64748B] text-xs font-medium mb-1.5">{icon}{label}</div>
    <div className="h-11 px-3 rounded-xl border border-[#E2E8F0] bg-white flex items-center justify-between text-[#172033] font-semibold text-sm">
      {value}<span className="text-[#94A3B8]">▾</span>
    </div>
  </div>
);

const LeftPanel: React.FC = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'model' | 'scenario'>('model');
  return (
    <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 h-full">
      <div className="flex gap-1 p-1 rounded-xl bg-[#F1F5F9] mb-5">
        <button onClick={() => setTab('model')} className="flex-1 py-2 rounded-lg text-sm font-semibold" style={tab === 'model' ? { background: 'linear-gradient(110deg,#642DF5,#315CEB)', color: '#fff' } : { color: '#64748B' }}>Model Studio</button>
        <button onClick={() => { setTab('scenario'); navigate('/freight/scenario'); }} className="flex-1 py-2 rounded-lg text-sm font-semibold" style={tab === 'scenario' ? { background: '#fff', color: '#172033' } : { color: '#64748B' }}>Scenario Studio</button>
      </div>
      <div className="font-bold text-[#172033] mb-4">Freight Model Setup</div>
      <SetupRow icon={<MapPin className="w-3.5 h-3.5" />} label="Study Area" value="Delhi–Mumbai (DFC Corridor)" />
      <SetupRow icon={<Calendar className="w-3.5 h-3.5" />} label="Base Year" value="2023" />
      <SetupRow icon={<Clock className="w-3.5 h-3.5" />} label="Forecast Horizon" value="2030" />
      <SetupRow icon={<Boxes className="w-3.5 h-3.5" />} label="Commodity" value="All Commodities (12)" />

      <div className="font-bold text-[#172033] mt-5 mb-3">Model Pipeline</div>
      {PIPELINE.map((p) => (
        <div key={p.label} className="flex items-center gap-3 py-1.5 text-sm text-[#334155]">
          {p.state === 'done' && <CheckCircle2 className="w-4 h-4" style={{ color: '#16A36A' }} />}
          {p.state === 'running' && <Loader2 className="w-4 h-4 animate-spin" style={{ color: '#5B3DF5' }} />}
          {p.state === 'pending' && <Circle className="w-4 h-4 text-[#CBD5E1]" />}
          {p.label}
        </div>
      ))}
    </div>
  );
};

const OD = [
  { l: 'Mumbai → Delhi/NCR', v: 34.8, w: 100 },
  { l: 'JNPA → Dadri', v: 28.1, w: 81 },
  { l: 'Mumbai → Jaipur', v: 12.6, w: 36 },
  { l: 'Mumbai → Indore', v: 10.2, w: 29 },
  { l: 'Others', v: 18.4, w: 53 },
];
const CMP = [
  ['Total Freight (MT)', '226.3', '268.4', '+18.6%'],
  ['Rail Share', '33.6%', '42.3%', '+8.7 pp'],
  ['Logistics Cost (₹/tonne)', '1,820', '1,560', '-14.3%'],
  ['CO₂ Emissions (Mt)', '71.0', '61.8', '-12.9%'],
];

const Bottom: React.FC = () => (
  <>
    <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5">
      <div className="font-bold text-[#172033] mb-4">OD Freight Flow (Top Corridors)</div>
      {OD.map((o) => (
        <div key={o.l} className="mb-3">
          <div className="flex justify-between text-sm mb-1"><span className="text-[#334155]">{o.l}</span><span className="font-semibold text-[#172033]">{o.v} MT</span></div>
          <div className="h-2 rounded-full bg-[#EEF1F6] overflow-hidden"><div className="h-full rounded-full" style={{ width: `${o.w}%`, background: 'linear-gradient(90deg,#642DF5,#06B6D4)' }} /></div>
        </div>
      ))}
    </div>
    <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 overflow-x-auto">
      <div className="font-bold text-[#172033] mb-4">Scenario Comparison (2030)</div>
      <table className="w-full text-sm">
        <thead><tr className="text-[#94A3B8] text-xs"><th className="text-left font-semibold pb-2">Metric</th><th className="text-right font-semibold pb-2">Baseline</th><th className="text-right font-semibold pb-2">With Investment</th><th className="text-right font-semibold pb-2">Change</th></tr></thead>
        <tbody>
          {CMP.map((r) => (
            <tr key={r[0]} className="border-t border-[#F1F5F9]">
              <td className="py-2.5 text-[#334155]">{r[0]}</td>
              <td className="py-2.5 text-right text-[#64748B]">{r[1]}</td>
              <td className="py-2.5 text-right font-semibold text-[#172033]">{r[2]}</td>
              <td className="py-2.5 text-right font-bold" style={{ color: r[3].startsWith('-') && !r[0].includes('Cost') && !r[0].includes('CO') ? '#DC4545' : '#16A36A' }}>{r[3]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </>
);

const cfg: DashboardConfig = {
  product: 'Freight',
  subtitle: 'Freight Intelligence',
  contextLabel: 'India Freight Corridor',
  scenarioLabel: 'Scenario: Infrastructure Investment',
  rightTabs: ['AI', 'Agents', 'Model', 'Validate'],
  rightTitle: 'Freight Intelligence Agents',
  agents: [
    { name: 'Demand Economist', desc: 'Estimate & forecast freight demand', status: 'RUNNING', icon: BarChart3, progress: 70 },
    { name: 'Mode Choice Analyst', desc: 'Optimise modal share (road / rail / coastal)', status: 'RUNNING', icon: Share2, progress: 55 },
    { name: 'Network Assignment Engineer', desc: 'Assign freight and analyse network utilisation', status: 'RUNNING', icon: Layers, progress: 40 },
    { name: 'Investment Analyst', desc: 'Evaluate infrastructure options & benefits', status: 'IDLE', icon: IndianRupee, progress: 10 },
  ],
  cotTabs: ['Reasoning', 'Assumptions', 'Evidence', 'Result'],
  cotText: 'Applying +20% rail capacity (DFC) and a new logistics park near Nashik. Recomputing mode choice and network assignment for the Delhi–Mumbai export corridor.',
  askPlaceholder: 'Ask DigiFi Freight…',
  mapVariant: 'freight',
  corridorLabel: 'Mumbai – Delhi DFC',
  kpis: [
    { label: 'Total Freight', value: '268.4 MT', delta: '+18.6%', up: true, icon: Truck },
    { label: 'Rail Share', value: '42.3%', delta: '+8.7 pp', up: true, icon: Share2 },
    { label: 'Road Share', value: '52.1%', delta: '-6.4 pp', up: false, icon: Truck },
    { label: 'Emissions', value: '61.8 MtCO₂e', delta: '-12.9%', up: true, icon: Leaf },
  ],
  leftPanel: <LeftPanel />,
  bottomCharts: <Bottom />,
};

export const FreightDashboard: React.FC = () => <ProductDashboard cfg={cfg} />;
export default FreightDashboard;
