import React, { useState, useEffect } from 'react';
import { ShieldCheck, ChevronDown } from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

type Row = { metric: string; modelled: string; observed: string; delta: string; verdict: string; color: string; source: string };

export const ValidationScorecard: React.FC<{ defaultOpen?: boolean }> = ({ defaultOpen = false }) => {
  const [data, setData] = useState<{ overall: string; rows: Row[]; note: string } | null>(null);
  const [open, setOpen] = useState(defaultOpen);
  useEffect(() => {
    fetch(`${API_BASE}/api/v2/freight/validation`).then((r) => r.json()).then(setData).catch(() => setData(null));
  }, []);
  if (!data || !data.rows?.length) return null;
  const ok = data.overall === 'Validated';

  return (
    <section className="rounded-3xl border border-[#E2E8F0] bg-white overflow-hidden">
      <button onClick={() => setOpen((o) => !o)} className="w-full flex items-center justify-between px-6 py-5">
        <span className="flex items-center gap-2.5 text-left">
          <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: '#EDE9FE', color: '#5B3DF5' }}><ShieldCheck className="w-[18px] h-[18px]" /></span>
          <span>
            <span className="flex items-center gap-2 text-[#172033] font-bold leading-tight">
              Model validation
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold" style={ok ? { background: '#DCFCE7', color: '#16A36A' } : { background: '#FEF3E2', color: '#E99A20' }}>{data.overall}</span>
            </span>
            <span className="block text-[#64748B] text-sm">Modelled baseline vs observed government figures</span>
          </span>
        </span>
        <ChevronDown className={`w-5 h-5 text-[#94A3B8] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-6 pb-6">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-[#94A3B8] text-xs"><th className="text-left font-semibold pb-2">Metric</th><th className="text-right font-semibold pb-2">Modelled</th><th className="text-right font-semibold pb-2">Observed</th><th className="text-right font-semibold pb-2">Δ</th><th className="text-right font-semibold pb-2">Verdict</th></tr></thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.metric} className="border-t border-[#F1F5F9]">
                    <td className="py-2.5 text-[#334155]"><div className="font-semibold">{r.metric}</div><div className="text-[11px] text-[#94A3B8]">{r.source}</div></td>
                    <td className="py-2.5 text-right font-semibold text-[#172033]">{r.modelled}</td>
                    <td className="py-2.5 text-right text-[#64748B]">{r.observed}</td>
                    <td className="py-2.5 text-right text-[#64748B]">{r.delta}</td>
                    <td className="py-2.5 text-right"><span className="px-2 py-0.5 rounded-full text-[11px] font-bold" style={{ background: `${r.color}1A`, color: r.color }}>{r.verdict}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[#94A3B8] text-[11px] mt-4 leading-relaxed">{data.note}</p>
        </div>
      )}
    </section>
  );
};

export default ValidationScorecard;
