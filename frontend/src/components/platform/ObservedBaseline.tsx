import React, { useState, useEffect } from 'react';
import { Landmark, ExternalLink, ChevronDown, ShieldCheck } from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

type Indicator = {
  metric: string; value: any; unit: string; period: string;
  data_class: string; source: string; url?: string; formula?: string;
};

// Honest data-class vocabulary → label + colours.
const DC: Record<string, { label: string; bg: string; fg: string }> = {
  govt_reported: { label: 'Official', bg: '#DCFCE7', fg: '#16A36A' },
  observed: { label: 'Observed', bg: '#E0F2FE', fg: '#0284C7' },
  modelled: { label: 'Derived', bg: '#EDE9FE', fg: '#6425F5' },
  heuristic_estimate: { label: 'Proxy', bg: '#FEF3E2', fg: '#E99A20' },
  not_found: { label: 'Data gap', bg: '#F1F5F9', fg: '#94A3B8' },
};

const Badge: React.FC<{ dc: string }> = ({ dc }) => {
  const c = DC[dc] || DC.observed;
  return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0" style={{ background: c.bg, color: c.fg }}>{c.label}</span>;
};

export const ObservedBaseline: React.FC<{ product: 'freight' | 'twin'; defaultOpen?: boolean }> = ({ product, defaultOpen = true }) => {
  const [data, setData] = useState<{ note: string; retrieved: string; indicators: Indicator[] } | null>(null);
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    fetch(`${API_BASE}/api/v2/${product}/baseline`).then((r) => r.json()).then(setData).catch(() => setData(null));
  }, [product]);

  if (!data) return null;

  return (
    <section className="rounded-3xl border border-[#E2E8F0] bg-white overflow-hidden">
      <button onClick={() => setOpen((o) => !o)} className="w-full flex items-center justify-between px-6 py-5">
        <span className="flex items-center gap-2.5 text-left">
          <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: '#EDE9FE', color: '#5B3DF5' }}><Landmark className="w-[18px] h-[18px]" /></span>
          <span>
            <span className="flex items-center gap-2 text-[#172033] font-bold leading-tight">
              Official India baseline
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1" style={{ background: '#DCFCE7', color: '#16A36A' }}><ShieldCheck className="w-3 h-3" /> Observed</span>
            </span>
            <span className="block text-[#64748B] text-sm">JNPA–WDFC–Dadri pilot · government-sourced · retrieved {data.retrieved}</span>
          </span>
        </span>
        <ChevronDown className={`w-5 h-5 text-[#94A3B8] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-6 pb-6">
          <p className="text-[#64748B] text-xs leading-relaxed mb-4 max-w-4xl">{data.note}</p>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {data.indicators.map((ind, i) => {
              const gap = ind.data_class === 'not_found';
              return (
                <div key={i} className="rounded-2xl border border-[#E2E8F0] p-4 flex flex-col" style={gap ? { background: '#FAFBFC' } : {}}>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <span className="text-[#64748B] text-xs font-semibold leading-snug">{ind.metric}</span>
                    <Badge dc={ind.data_class} />
                  </div>
                  {gap ? (
                    <div className="text-[#94A3B8] text-sm font-medium">Not published publicly</div>
                  ) : (
                    <div className="text-[#172033] font-extrabold leading-tight" style={{ fontSize: String(ind.value).length > 14 ? '0.95rem' : '1.35rem' }}>
                      {typeof ind.value === 'number' ? ind.value.toLocaleString('en-IN') : ind.value}
                      {ind.unit && <span className="text-[#64748B] font-semibold text-xs ml-1.5">{ind.unit}</span>}
                    </div>
                  )}
                  <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                    <span className="text-[#94A3B8] text-[11px] truncate">{ind.period !== '—' ? ind.period + ' · ' : ''}{ind.source}</span>
                    {ind.url && <a href={ind.url} target="_blank" rel="noopener noreferrer" className="text-[#5B3DF5] shrink-0" title={ind.source}><ExternalLink className="w-3.5 h-3.5" /></a>}
                  </div>
                  {ind.formula && <div className="text-[#94A3B8] text-[10px] mt-1 italic">= {ind.formula}</div>}
                </div>
              );
            })}
          </div>
          <p className="text-[#94A3B8] text-[11px] mt-4">Observed/government-reported figures with provenance. Fields marked <span className="font-semibold">Data gap</span> are not published publicly and are shown as gaps, not estimates. Scenario-engine outputs elsewhere are illustrative/uncalibrated until this data is ingested.</p>
        </div>
      )}
    </section>
  );
};

export default ObservedBaseline;
