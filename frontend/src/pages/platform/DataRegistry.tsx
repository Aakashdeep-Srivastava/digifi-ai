import React, { useEffect, useState } from 'react';
import { Database } from 'lucide-react';
import { PlatformNav } from '../../components/platform/PlatformNav';
import { DataClassBadge } from '../../components/platform/DataClassBadge';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const StatusBadge: React.FC<{ s: string }> = ({ s }) => {
  const map: Record<string, { bg: string; fg: string }> = {
    Registered: { bg: '#F1F5F9', fg: '#64748B' },
    Ingested: { bg: '#DBEAFE', fg: '#2563EB' },
    Validated: { bg: '#DCFCE7', fg: '#16A36A' },
  };
  const m = map[s] || map.Registered;
  return <span className="px-2.5 py-1 rounded-full text-xs font-bold" style={{ background: m.bg, color: m.fg }}>{s}</span>;
};

const FeedTag: React.FC<{ f: string }> = ({ f }) => (
  <span className="text-xs font-semibold" style={{ color: f === 'twin' ? '#06B6D4' : f === 'both' ? '#6425F5' : '#2563EB' }}>
    {f === 'both' ? 'Freight · Twin' : f === 'twin' ? 'Twin' : 'Freight'}
  </span>
);

export const DataRegistry: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    fetch(`${API_BASE}/api/v2/platform/datasets`).then((r) => r.json()).then(setData).catch(() => setData(null)).finally(() => setLoading(false));
  }, []);
  const ds = data?.datasets || [];
  const sum = data?.summary;

  return (
    <div className="min-h-screen" style={{ background: '#F8FAFC' }}>
      <PlatformNav />
      <main className="max-w-[1300px] mx-auto px-6 py-10">
        <div className="flex items-start gap-4 mb-2">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0" style={{ background: 'linear-gradient(110deg,#642DF5,#315CEB,#06B6D4)' }}><Database className="w-6 h-6" /></div>
          <div>
            <h1 className="text-3xl font-extrabold text-[#172033]">Data &amp; Knowledge Register</h1>
            <p className="text-[#64748B] mt-1">Official India freight data sources powering Digifi Freight &amp; Twin.</p>
          </div>
        </div>

        {/* summary + honesty note */}
        <div className="flex flex-wrap items-center gap-3 my-6">
          {sum && (
            <>
              <span className="px-3 py-1.5 rounded-full text-sm font-semibold" style={{ background: '#EDE9FE', color: '#4325C7' }}>{sum.total} sources</span>
              {Object.entries(sum.by_status || {}).map(([k, v]: any) => <StatusBadge key={k} s={`${k}: ${v}`} />)}
            </>
          )}
          <span className="px-3 py-1.5 rounded-full text-sm font-semibold" style={{ background: '#FEF3E2', color: '#E99A20' }}>
            0 ingested — current model numbers are illustrative/synthetic until calibrated
          </span>
        </div>

        <div className="rounded-3xl border border-[#E2E8F0] bg-white overflow-x-auto">
          <table className="w-full text-sm min-w-[900px]">
            <thead>
              <tr className="text-[#94A3B8] text-xs border-b border-[#E2E8F0]">
                {['#', 'Source', 'What we take', 'Feeds', 'Priority', 'Data class', 'Refresh', 'Status'].map((h) => (
                  <th key={h} className="text-left font-semibold px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={8} className="px-4 py-8 text-center text-[#94A3B8]">Loading register…</td></tr>}
              {ds.map((d: any) => (
                <tr key={d.n} className="border-b border-[#F1F5F9] hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 text-[#94A3B8] font-mono">{d.n}</td>
                  <td className="px-4 py-3 font-bold text-[#172033]">{d.name}<div className="text-[11px] text-[#94A3B8] font-normal">{d.access}</div></td>
                  <td className="px-4 py-3 text-[#64748B] max-w-[320px]">{d.takes}</td>
                  <td className="px-4 py-3"><FeedTag f={d.feeds} /></td>
                  <td className="px-4 py-3"><span className="font-semibold text-[#334155]">{d.priority}</span></td>
                  <td className="px-4 py-3"><DataClassBadge dataClass={d.data_class} /></td>
                  <td className="px-4 py-3 text-[#64748B]">{d.refresh}</td>
                  <td className="px-4 py-3"><StatusBadge s={d.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-[#94A3B8] text-xs mt-5">
          Ingestion order (PRD 6.3.3): P0 sources first (LGD, ICEGATE, DFCCIL, GatiShakti → e-way bill, IPA, FASTag, LDB).
          ULIP connector is built to spec and mocked with labelled synthetic data until approved credentials are provided.
          No source is scraped behind a login.
        </p>
      </main>
    </div>
  );
};

export default DataRegistry;
