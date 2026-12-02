import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const VIOLET: [number, number, number] = [100, 45, 245];
const INK: [number, number, number] = [23, 32, 51];
const MUTE: [number, number, number] = [100, 116, 139];
const inr = (n: number) => `INR ${Number(n || 0).toLocaleString('en-IN')}`;

function header(doc: jsPDF, title: string, subtitle: string) {
  doc.setFillColor(...VIOLET);
  doc.rect(0, 0, 210, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15);
  doc.text('Digifi AI', 14, 12);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
  doc.text(title, 14, 19);
  doc.setFontSize(7.5); doc.setTextColor(220, 215, 255);
  doc.text('Xphora AI Technology Pvt Ltd  ·  digifi-ai.vercel.app', 196, 12, { align: 'right' });
  doc.text(subtitle, 196, 19, { align: 'right' });
}

function footer(doc: jsPDF, note: string) {
  const h = (doc as any).internal.pageSize.getHeight();
  doc.setDrawColor(233, 230, 242); doc.line(14, h - 18, 196, h - 18);
  doc.setFont('helvetica', 'italic'); doc.setFontSize(6.8); doc.setTextColor(...MUTE);
  doc.text(doc.splitTextToSize(note, 182), 14, h - 13);
}

/** MSME export plan → branded PDF. */
export function downloadExportPlanPdf(res: any) {
  const bp = res.business_plan; const m = bp.summary_metrics;
  const doc = new jsPDF();
  const stamp = new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
  header(doc, 'MSME Export Plan', stamp);

  doc.setTextColor(...INK); doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
  doc.text(`${res.origin.name}  →  ${res.gateway.name}  →  ${res.destination.port_of_entry}, ${res.destination.name}`, 14, 38);

  autoTable(doc, {
    startY: 44, theme: 'plain', styles: { fontSize: 9, cellPadding: 1.5 },
    body: [
      ['Cost / TEU', inr(m.cost_per_teu_inr), 'Transit', `${m.transit_days} days`],
      ['Total cost', inr(m.total_cost_inr), 'Emissions', `${m.emissions_tco2e} tCO2e`],
      ['Inland mode', String(m.inland_mode).toUpperCase(), 'Incoterm', bp.incoterm],
    ],
    columnStyles: { 0: { fontStyle: 'bold', textColor: MUTE }, 2: { fontStyle: 'bold', textColor: MUTE } },
  });

  autoTable(doc, {
    startY: (doc as any).lastAutoTable.finalY + 6, head: [['Leg', 'Mode', 'Distance', 'Time', 'Cost']],
    body: bp.legs.map((l: any) => [`${l.leg}\n${l.from} -> ${l.to}`, l.mode, l.distance, l.time, inr(l.cost_inr)]),
    headStyles: { fillColor: VIOLET, fontSize: 8.5 }, styles: { fontSize: 8, cellPadding: 2 },
    columnStyles: { 4: { halign: 'right' } },
  });

  autoTable(doc, {
    startY: (doc as any).lastAutoTable.finalY + 6, head: [['Cost breakdown', 'INR']],
    body: bp.cost_breakdown.map((c: [string, number]) => [c[0], inr(c[1])]),
    headStyles: { fillColor: [49, 92, 235], fontSize: 8.5 }, styles: { fontSize: 8, cellPadding: 2 },
    columnStyles: { 1: { halign: 'right' } },
  });

  let y = (doc as any).lastAutoTable.finalY + 8;
  const section = (t: string) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...VIOLET); doc.text(t, 14, y); y += 5; doc.setTextColor(...INK); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); };
  const lines = (arr: string[]) => { arr.forEach((s) => { const w = doc.splitTextToSize('- ' + s, 182); doc.text(w, 14, y); y += w.length * 4.2; }); y += 2; };

  if (y > 240) { doc.addPage(); y = 20; }
  section('Recommendations'); lines(bp.recommendations || []);
  section('Corridor risks'); lines((bp.risks || []).map((r: any) => `${r.label} (${r.severity}) — ${r.mitigation}`));
  section('Compliance checklist'); doc.text(doc.splitTextToSize((bp.compliance || []).join('  ·  '), 182), 14, y); y += 8;
  if (bp.narrative) { section('Analyst note'); doc.text(doc.splitTextToSize(bp.narrative, 182), 14, y); }

  footer(doc, bp.notes || 'DPIIT inland costs are government-reported; sea rates/distances and risk severities are illustrative.');
  doc.save(`digifi-export-${res.destination.iso}-${Date.now()}.pdf`);
}

/** MSME export plan → CSV (legs + cost + summary). */
export function downloadExportPlanCsv(res: any) {
  const bp = res.business_plan; const m = bp.summary_metrics;
  const rows: string[][] = [
    ['Digifi AI — MSME Export Plan'],
    ['Origin', res.origin.name], ['Gateway port', res.gateway.name],
    ['Destination', `${res.destination.port_of_entry}, ${res.destination.name}`],
    ['Cost per TEU (INR)', String(m.cost_per_teu_inr)], ['Total cost (INR)', String(m.total_cost_inr)],
    ['Transit (days)', String(m.transit_days)], ['Emissions (tCO2e)', String(m.emissions_tco2e)],
    ['Incoterm', bp.incoterm], [],
    ['Leg', 'Mode', 'Distance', 'Time', 'Cost (INR)'],
    ...bp.legs.map((l: any) => [l.leg, l.mode, l.distance, l.time, String(l.cost_inr)]),
  ];
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `digifi-export-${res.destination.iso}-${Date.now()}.csv`;
  a.click(); URL.revokeObjectURL(url);
}
