import React from 'react';

/**
 * Honesty badge for every data point (PRD rule 3 / T4).
 * Numbers are never shown without a provenance label.
 */
const MAP: Record<string, { label: string; bg: string; fg: string; note: string }> = {
  illustrative: { label: 'Illustrative', bg: '#F1F5F9', fg: '#64748B', note: 'Placeholder values shown while a run loads.' },
  heuristic_estimate: { label: 'Heuristic estimate', bg: '#FEF3E2', fg: '#E99A20', note: 'Quick heuristic, not a calibrated engine.' },
  synthetic: { label: 'Synthetic', bg: '#EDE9FE', fg: '#5B3DF5', note: 'Clearly-labelled synthetic data.' },
  modelled: { label: 'Modelled', bg: '#DCFCE7', fg: '#16A36A', note: 'Computed by the deterministic freight engine. Parameters are illustrative assumptions — calibration to ingested data is pending (T13/T14).' },
  observed: { label: 'Observed', bg: '#DBEAFE', fg: '#2563EB', note: 'From an observed/ingested dataset.' },
  govt_reported: { label: 'Govt-reported', bg: '#DBEAFE', fg: '#2563EB', note: 'From an official government source.' },
};

export const DataClassBadge: React.FC<{ dataClass?: string; title?: string }> = ({ dataClass = 'illustrative', title }) => {
  const m = MAP[dataClass] || MAP.illustrative;
  return (
    <span
      title={title || `Data provenance: ${m.label}. ${m.note}`}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold select-none"
      style={{ background: m.bg, color: m.fg }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: m.fg }} />
      {m.label}
    </span>
  );
};

export default DataClassBadge;
