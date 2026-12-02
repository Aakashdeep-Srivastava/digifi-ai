import React, { useState, useRef, useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ComposableMap, Geographies, Geography, Marker, Line, ZoomableGroup } from 'react-simple-maps';
import { Plus, Minus, Maximize2, Anchor, Building2, TrainFront, Truck, Layers, Ship, Package, TriangleAlert } from 'lucide-react';

export type RiskPoint = { id: string; label: string; lon: number; lat: number; severity: number; severity_label: string; color: string; cause?: string; mitigation?: string };

const GEO = '/geo-countries.json';

type Kind = 'port' | 'icd' | 'city' | 'rail' | 'truck';
type Node = { id: string; label: string; coords: [number, number]; kind: Kind };

// [lon, lat] — real geographic positions on India's western export corridor
const NODES: Node[] = [
  { id: 'jnpa', label: 'JNPA (Mumbai)', coords: [72.95, 18.95], kind: 'port' },
  { id: 'surat', label: 'Surat', coords: [72.83, 21.17], kind: 'city' },
  { id: 'vadodara', label: 'Vadodara', coords: [73.18, 22.30], kind: 'truck' },
  { id: 'ahmedabad', label: 'Ahmedabad', coords: [72.57, 23.03], kind: 'city' },
  { id: 'indore', label: 'Indore', coords: [75.86, 22.72], kind: 'city' },
  { id: 'bhopal', label: 'Bhopal', coords: [77.41, 23.26], kind: 'city' },
  { id: 'jaipur', label: 'Jaipur', coords: [75.79, 26.91], kind: 'rail' },
  { id: 'delhi', label: 'Delhi — Dadri (NCR)', coords: [77.32, 28.55], kind: 'icd' },
  { id: 'nagpur', label: 'Nagpur', coords: [79.09, 21.15], kind: 'city' },
  { id: 'kolkata', label: 'Kolkata', coords: [88.36, 22.57], kind: 'city' },
];
const byId = (id: string) => NODES.find((n) => n.id === id)!;

// Western Dedicated Freight Corridor: JNPA -> Vadodara -> Ahmedabad -> Jaipur -> Dadri
const CORRIDOR = ['jnpa', 'vadodara', 'ahmedabad', 'jaipur', 'delhi'];
const HIGHWAY = ['jnpa', 'surat', 'indore', 'bhopal', 'nagpur'];
const RAIL_SPUR = ['ahmedabad', 'jaipur'];

const ICONS: Record<Kind, React.ComponentType<any> | null> = {
  port: Anchor, icd: Building2, rail: TrainFront, truck: Truck, city: null,
};

const Legend: React.FC<{ variant: 'freight' | 'twin' }> = ({ variant }) => (
  <div className="absolute bottom-5 right-5 bg-white/95 backdrop-blur-sm border border-[#E2E8F0] rounded-2xl p-4 text-xs w-56 z-10">
    <div className="font-bold text-[#172033] mb-2.5">Legend</div>
    {[
      { c: '#5B3DF5', l: 'Port', icon: <Anchor className="w-3.5 h-3.5" /> },
      { c: '#5B3DF5', l: 'Logistics Park / ICD', icon: <Building2 className="w-3.5 h-3.5" /> },
      { c: '#06B6D4', l: variant === 'twin' ? 'Rail Corridor (DFC)' : 'Dedicated Freight Corridor', line: true },
      { c: '#7C3AED', l: variant === 'twin' ? 'Road Corridor' : 'Rail Network', line: true },
      { c: '#E99A20', l: variant === 'twin' ? 'Moderate Delay' : 'National Highway', line: true },
      { c: '#EC4899', l: variant === 'twin' ? 'High Congestion' : 'Freight Flow (MT)', line: true },
      { c: '#E99A20', l: 'Risk / Incident point', icon: <TriangleAlert className="w-3.5 h-3.5" /> },
    ].map((r, i) => (
      <div key={i} className="flex items-center gap-2.5 py-[3px] text-[#64748B]">
        {r.line ? <span className="w-5 h-[3px] rounded-full" style={{ background: r.c }} /> : <span style={{ color: r.c }}>{r.icon}</span>}
        <span>{r.l}</span>
      </div>
    ))}
  </div>
);

const NodeMarker: React.FC<{ n: Node }> = ({ n }) => {
  const Icon = ICONS[n.kind];
  const major = ['port', 'icd', 'rail', 'truck'].includes(n.kind);
  return (
    <Marker coordinates={n.coords}>
      {major ? (
        <>
          <circle className="map-node" r={11} fill="url(#nodeGrad)" stroke="#fff" strokeWidth={2} style={{ filter: 'drop-shadow(0 2px 4px rgba(16,24,40,0.25))' }} />
          {Icon && (
            <g transform="translate(-7,-7)">
              <Icon width={14} height={14} color="#fff" strokeWidth={2.2} />
            </g>
          )}
        </>
      ) : (
        <circle r={3} fill="#94A3B8" stroke="#fff" strokeWidth={1} />
      )}
      <text textAnchor="middle" y={major ? 26 : 16}
        style={{ fontFamily: 'inherit', fontSize: major ? 11 : 10, fontWeight: major ? 700 : 600, fill: '#334155', paintOrder: 'stroke', stroke: '#F8FAFC', strokeWidth: 3 }}>
        {n.label}
      </text>
    </Marker>
  );
};

const routePoints = (ids: string[]): [number, number][] => ids.map((id) => byId(id).coords);

// Live transport "vehicles" on the corridor (logistics-tracker / Uber style)
type Vehicle = { id: string; coords: [number, number]; icon: React.ComponentType<any>; color: string };
const VEHICLES: Vehicle[] = [
  { id: 'ship', coords: [72.35, 19.35], icon: Ship, color: '#06B6D4' },      // EXIM vessel off JNPA
  { id: 'train', coords: [74.2, 25.1], icon: TrainFront, color: '#5B3DF5' }, // rake on the Western DFC
  { id: 'truck1', coords: [73.0, 21.0], icon: Truck, color: '#2563EB' },     // road leg, Surat–Vadodara
  { id: 'truck2', coords: [76.7, 27.7], icon: Truck, color: '#EC4899' },     // last mile into NCR
  { id: 'cargo', coords: [75.9, 26.0], icon: Package, color: '#E99A20' },    // container en route to Jaipur ICD
];

const VehicleMarker: React.FC<{ v: Vehicle; i: number }> = ({ v, i }) => {
  const Icon = v.icon;
  return (
    <Marker coordinates={v.coords}>
      {/* pulsing "live" ring (SMIL — reliable inside SVG) */}
      <circle r={9} fill="none" stroke={v.color} strokeWidth={1.5} opacity={0.5}>
        <animate attributeName="r" values="9;20;9" dur="2.2s" begin={`${i * 0.4}s`} repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.55;0;0.55" dur="2.2s" begin={`${i * 0.4}s`} repeatCount="indefinite" />
      </circle>
      {/* vehicle pill — outer g carries the GSAP bob (no transform attr React would overwrite) */}
      <g className="map-vehicle">
        <g transform="translate(-13,-13)">
          <rect x={0} y={0} width={26} height={26} rx={9} fill="#ffffff" stroke={v.color} strokeWidth={1.5}
            style={{ filter: 'drop-shadow(0 3px 6px rgba(16,24,40,0.28))' }} />
          <g transform="translate(5,5)"><Icon width={16} height={16} color={v.color} strokeWidth={2.1} /></g>
        </g>
      </g>
    </Marker>
  );
};

// Risk / incident marker — pulsing ring coloured by severity, native SVG tooltip.
const RiskMarker: React.FC<{ r: RiskPoint }> = ({ r }) => (
  <Marker coordinates={[r.lon, r.lat]}>
    <title>{`${r.label} — ${r.severity_label} risk${r.cause ? `\n${r.cause}` : ''}${r.mitigation ? `\nMitigation: ${r.mitigation}` : ''}`}</title>
    <circle r={7} fill="none" stroke={r.color} strokeWidth={1.5} opacity={0.6}>
      <animate attributeName="r" values="7;17;7" dur="2s" repeatCount="indefinite" />
      <animate attributeName="opacity" values="0.6;0;0.6" dur="2s" repeatCount="indefinite" />
    </circle>
    <g transform="translate(-9,-9)">
      <rect x={0} y={0} width={18} height={18} rx={6} fill="#fff" stroke={r.color} strokeWidth={1.5}
        style={{ filter: 'drop-shadow(0 2px 4px rgba(16,24,40,0.25))' }} />
      <g transform="translate(2.5,2.5)"><TriangleAlert width={13} height={13} color={r.color} strokeWidth={2.3} /></g>
    </g>
  </Marker>
);

// Travelling freight pulses that move along the corridor path (SMIL motion).
const Pulses: React.FC = () => (
  <>
    {[0, 1, 2, 3].map((i) => (
      <circle key={i} r={4} fill="#EC4899" opacity={0.9} style={{ filter: 'drop-shadow(0 0 4px rgba(236,72,153,0.8))' }}>
        <animateMotion dur="5s" begin={`${i * 1.25}s`} repeatCount="indefinite" rotate="auto">
          <mpath href="#dfcCorridor" />
        </animateMotion>
        <animate attributeName="r" values="3;5;3" dur="1.1s" repeatCount="indefinite" />
      </circle>
    ))}
  </>
);

export const IndiaMap: React.FC<{ variant?: 'freight' | 'twin'; corridorLabel?: string; risks?: RiskPoint[] }> = ({ variant = 'freight', corridorLabel = 'Mumbai – Delhi DFC', risks = [] }) => {
  const [zoom, setZoom] = useState(1);
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add(
        { reduce: '(prefers-reduced-motion: reduce)', normal: '(prefers-reduced-motion: no-preference)' },
        (c) => {
          if (c.conditions!.reduce) return;
          // Nodes pop in on load.
          gsap.from('.map-node', { scale: 0, transformOrigin: '50% 50%', duration: 0.5, ease: 'back.out(2)', stagger: 0.05, delay: 0.25 });
          // Freight flows continuously along the corridor (dash offset loop — React never sets this).
          gsap.to('.corridor-flow', { strokeDashoffset: -20, duration: 0.9, ease: 'none', repeat: -1 });
          // Vehicles bob as if live.
          gsap.to('.map-vehicle', { y: -3, duration: 1.5, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.25 });
        }
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="relative w-full h-full rounded-3xl overflow-hidden border border-[#E2E8F0]"
      style={{ background: 'radial-gradient(900px 500px at 55% 30%, #F3F0FF, #F8FAFC 70%)' }}>
      <ComposableMap projection="geoMercator" projectionConfig={{ center: [80, 22.5], scale: 1050 }} style={{ width: '100%', height: '100%' }}>
        <defs>
          <linearGradient id="nodeGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#642DF5" /><stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
        </defs>
        <ZoomableGroup zoom={zoom} center={[80, 22.5]} onMoveEnd={({ zoom: z }) => setZoom(z)} minZoom={1} maxZoom={5}>
          <Geographies geography={GEO}>
            {({ geographies }) =>
              geographies
                .filter((g) => g.properties.name === 'India')
                .map((geo) => (
                  <Geography key={geo.rsmKey} geography={geo}
                    fill="#EEF0FB" stroke="#C7CBE8" strokeWidth={0.6}
                    style={{ default: { outline: 'none' }, hover: { outline: 'none', fill: '#E7E9FA' }, pressed: { outline: 'none' } }} />
                ))
            }
          </Geographies>

          {/* Secondary networks */}
          <Line coordinates={routePoints(HIGHWAY)} stroke="#E99A20" strokeWidth={1.4} strokeLinecap="round" opacity={0.65} />
          <Line coordinates={routePoints(RAIL_SPUR)} stroke="#7C3AED" strokeWidth={1.4} strokeLinecap="round" opacity={0.55} />
          <Line coordinates={routePoints(['delhi', 'nagpur'])} stroke="#7C3AED" strokeWidth={1.1} strokeLinecap="round" opacity={0.4} />

          {/* Main DFC corridor: glow + line (id anchors the pulse motion) + freight-flow dash */}
          <Line coordinates={routePoints(CORRIDOR)} stroke="#06B6D4" strokeWidth={6} strokeLinecap="round" opacity={0.22} />
          <Line id="dfcCorridor" coordinates={routePoints(CORRIDOR)} stroke="#06B6D4" strokeWidth={2.4} strokeLinecap="round" />
          <Line className="corridor-flow" coordinates={routePoints(CORRIDOR)} stroke="#EC4899" strokeWidth={1.4} strokeLinecap="round" strokeDasharray="4 6" />

          <Pulses />
          {NODES.map((n) => <NodeMarker key={n.id} n={n} />)}
          {VEHICLES.map((v, i) => <VehicleMarker key={v.id} v={v} i={i} />)}
          {risks.map((r) => <RiskMarker key={r.id} r={r} />)}
        </ZoomableGroup>
      </ComposableMap>

      {/* Corridor pill */}
      <div className="absolute left-1/2 top-4 -translate-x-1/2 px-3 py-1.5 rounded-full text-white text-xs font-semibold shadow-md flex items-center gap-1.5 z-10"
        style={{ background: 'linear-gradient(110deg,#642DF5,#315CEB,#06B6D4)' }}>
        <TrainFront className="w-3.5 h-3.5" /> {corridorLabel}
      </div>

      {/* Scenario layers */}
      <button className="absolute top-4 right-5 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/95 border border-[#E2E8F0] text-[#334155] text-sm font-semibold shadow-sm z-10">
        <Layers className="w-4 h-4" /> {variant === 'twin' ? 'Scenario Library' : 'Scenario Layers'}
      </button>

      {/* Zoom controls */}
      <div className="absolute top-20 right-5 flex flex-col gap-2 z-10">
        <button onClick={() => setZoom((z) => Math.min(5, z + 0.5))} className="w-9 h-9 rounded-xl bg-white/95 border border-[#E2E8F0] flex items-center justify-center text-[#64748B] hover:text-[#172033] shadow-sm"><Plus className="w-4 h-4" /></button>
        <button onClick={() => setZoom((z) => Math.max(1, z - 0.5))} className="w-9 h-9 rounded-xl bg-white/95 border border-[#E2E8F0] flex items-center justify-center text-[#64748B] hover:text-[#172033] shadow-sm"><Minus className="w-4 h-4" /></button>
        <button onClick={() => setZoom(1)} className="w-9 h-9 rounded-xl bg-white/95 border border-[#E2E8F0] flex items-center justify-center text-[#64748B] hover:text-[#172033] shadow-sm"><Maximize2 className="w-4 h-4" /></button>
      </div>

      <Legend variant={variant} />
    </div>
  );
};

export default IndiaMap;
