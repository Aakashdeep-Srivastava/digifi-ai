import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Ship, TrainFront, ArrowRight, Boxes, Database, Users } from 'lucide-react';
import { PlatformNav } from '../../components/platform/PlatformNav';

const BRAND = 'linear-gradient(110deg, #642DF5 0%, #315CEB 58%, #06B6D4 100%)';

const ProductCard: React.FC<{ title: string; tag: string; desc: string; points: string[]; icon: React.ReactNode; onClick: () => void }> = ({ title, tag, desc, points, icon, onClick }) => (
  <button onClick={onClick} className="text-left rounded-3xl border border-[#E2E8F0] bg-white p-8 hover:-translate-y-1 transition-transform" style={{ boxShadow: '0 8px 30px rgba(16,24,40,0.04)' }}>
    <div className="flex items-center justify-between mb-5">
      <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white" style={{ background: BRAND }}>{icon}</div>
      <span className="px-3 py-1 rounded-full text-xs font-semibold" style={{ background: '#EDE9FE', color: '#4325C7' }}>{tag}</span>
    </div>
    <h3 className="text-2xl font-extrabold text-[#172033] mb-2">{title}</h3>
    <p className="text-[#64748B] leading-relaxed mb-5">{desc}</p>
    <ul className="space-y-2 mb-6">
      {points.map((p) => <li key={p} className="text-[#334155] text-sm flex gap-2"><span style={{ color: '#5B3DF5' }}>•</span>{p}</li>)}
    </ul>
    <span className="inline-flex items-center gap-2 font-semibold" style={{ color: '#5B3DF5' }}>Open studio <ArrowRight className="w-4 h-4" /></span>
  </button>
);

export const PlatformHome: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen" style={{ background: '#F8FAFC' }}>
      <PlatformNav />
      <main className="max-w-[1300px] mx-auto px-6 py-10">
        <div className="mb-10">
          <span className="inline-block px-3.5 py-1.5 rounded-full text-[13px] font-semibold mb-4" style={{ background: '#EDE9FE', color: '#4325C7' }}>Xphora AI · India Freight Intelligence</span>
          <h1 className="text-[2.8rem] leading-[1.1] font-extrabold text-[#172033] tracking-tight mb-3">Agentic intelligence for India's export freight networks</h1>
          <p className="text-[#64748B] text-[1.1rem] max-w-2xl leading-relaxed">One platform, two scenario studios — an operational port digital twin and a strategic freight model — over a shared agent runtime and India multimodal network.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <ProductCard
            title="DigiTwin"
            tag="Operational"
            icon={<Ship className="w-7 h-7" />}
            desc="Port-hinterland evacuation digital twin — move import/export containers from port to inland ICDs with road, rail and multimodal coordination."
            points={['Container lifecycle & terminal capacity', 'Evacuation optimisation & gate slots', 'Disruption what-ifs with human approval']}
            onClick={() => navigate('/twin')}
          />
          <ProductCard
            title="Digifi Freight"
            tag="Strategic"
            icon={<TrainFront className="w-7 h-7" />}
            desc="Freight corridor scenario studio — model India's export demand, mode choice and network assignment, and appraise infrastructure investment."
            points={['Corridor demand & OD across modes', 'DFC / MMLP / ICD scenarios to 2047', 'Cost, time & sustainability comparison']}
            onClick={() => navigate('/freight')}
          />
        </div>

        <div className="grid md:grid-cols-2 gap-6 mt-6">
          <div className="rounded-3xl border border-[#E2E8F0] bg-white p-7 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: '#EDE9FE', color: '#5B3DF5' }}><Database className="w-6 h-6" /></div>
            <div><div className="font-bold text-[#172033]">Data & knowledge</div><div className="text-[#64748B] text-sm">Shared ingestion, document intelligence and provenance.</div></div>
          </div>
          <div className="rounded-3xl border border-[#E2E8F0] bg-white p-7 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: '#EDE9FE', color: '#5B3DF5' }}><Users className="w-6 h-6" /></div>
            <div><div className="font-bold text-[#172033]">Agent runtime</div><div className="text-[#64748B] text-sm">One commander, domain tools, adversarial review & approval.</div></div>
          </div>
        </div>
      </main>
    </div>
  );
};

const ModulePlaceholder: React.FC<{ title: string; desc: string; icon: React.ReactNode }> = ({ title, desc, icon }) => (
  <div className="min-h-screen" style={{ background: '#F8FAFC' }}>
    <PlatformNav />
    <main className="max-w-[1100px] mx-auto px-6 py-16">
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-12 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5 text-white" style={{ background: BRAND }}>{icon}</div>
        <h1 className="text-3xl font-extrabold text-[#172033] mb-2">{title}</h1>
        <p className="text-[#64748B] max-w-xl mx-auto">{desc}</p>
      </div>
    </main>
  </div>
);

export const DataPage: React.FC = () => (
  <ModulePlaceholder title="Data & Knowledge" icon={<Database className="w-8 h-8" />} desc="Shared data ingestion, dataset registry, document intelligence and provenance for both DigiTwin and Freight. India open-data and export datasets connect here." />
);

export const AgentsPage: React.FC = () => (
  <ModulePlaceholder title="Agent Intelligence" icon={<Users className="w-8 h-8" />} desc="The shared Digifi agent runtime — a commander that selects domain tools, runs reasoning with adversarial review, and routes consequential actions through human approval." />
);

export default PlatformHome;
