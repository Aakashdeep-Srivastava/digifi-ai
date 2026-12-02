import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useScrolled } from '../components/platform/LayoutToggle';
import {
  ChevronDown, ArrowRight, Menu, X, TrendingUp, Layers, BarChart3, Leaf, Truck,
  Activity, TriangleAlert, SlidersHorizontal, Rocket, Database, ShieldCheck, Box,
  TrainFront, Target, FileText, Bot, MapPin, GitBranch, CheckCircle2, Play,
} from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const GRAD = 'linear-gradient(110deg, #6425F5 0%, #315CEB 58%, #06B6D4 100%)';
const APP = '/platform';
const DEMO = 'mailto:aakashdeep@xphoraai.com?subject=Digifi%20AI%20demo';

/* ---------------------------------------------------------------- Nav ---- */
const Dropdown: React.FC<{ label: string; items: { label: string; onClick: () => void }[] }> = ({ label, items }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="flex items-center gap-1 px-2 py-2 text-[15px] font-semibold text-[#334155] hover:text-[#17152B] transition-colors">
        {label} <ChevronDown className={`w-4 h-4 text-[#94A3B8] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute left-0 top-full pt-2 z-50">
          <div className="menu-enter min-w-[240px] rounded-2xl border border-[#EAE7F2] bg-white p-2 shadow-xl">
            {items.map((it) => (
              <button key={it.label} onClick={() => { setOpen(false); it.onClick(); }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#334155] hover:bg-[#F8F7FC] hover:text-[#6425F5] transition-colors">
                {it.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const Nav: React.FC = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const scrolled = useScrolled(6);
  const go = (p: string) => () => { setOpen(false); if (p.startsWith('#')) document.querySelector(p)?.scrollIntoView({ behavior: 'smooth' }); else navigate(p); };
  return (
    <header className={`sticky top-0 z-50 backdrop-blur-xl transition-[box-shadow,background-color] duration-200 ${scrolled ? 'bg-white/85 shadow-[0_1px_0_rgba(234,231,242,0.9),0_10px_28px_rgba(23,21,43,0.05)]' : 'bg-white/70'}`}>
      <div className="max-w-[1400px] mx-auto px-6 h-[72px] flex items-center justify-between">
        <button onClick={go('/')} className="flex items-center gap-2.5 shrink-0">
          <img src="/digifi_icon.png" alt="Digifi" className="w-9 h-9 object-contain" />
          <span className="text-[1.35rem] font-extrabold tracking-tight text-[#17152B]">Digifi AI</span>
        </button>
        <nav className="hidden lg:flex items-center gap-6">
          <Dropdown label="Products" items={[{ label: 'Digifi Freight — Strategic Model', onClick: go('/freight') }, { label: 'Digifi Twin — Operational Twin', onClick: go('/twin') }, { label: 'Platform overview', onClick: go('/platform') }]} />
          <Dropdown label="Solutions" items={[{ label: 'Corridor & infrastructure planning', onClick: go('#freight') }, { label: 'Port evacuation & operations', onClick: go('#twin') }, { label: 'Shared core', onClick: go('#core') }]} />
          <button onClick={go('#core')} className="px-2 py-2 text-[15px] font-semibold text-[#334155] hover:text-[#17152B]">Research</button>
          <button onClick={go('#company')} className="px-2 py-2 text-[15px] font-semibold text-[#334155] hover:text-[#17152B]">Company</button>
        </nav>
        <div className="hidden lg:flex items-center gap-3">
          <a href={DEMO} className="px-5 h-11 inline-flex items-center rounded-xl border border-[#EAE7F2] font-semibold text-[#17152B] hover:border-[#6425F5]/40 transition-colors">Book a Demo</a>
          <button onClick={go(APP)} className="px-5 h-11 inline-flex items-center gap-2 rounded-xl text-white font-semibold" style={{ background: GRAD, boxShadow: '0 6px 20px rgba(100,37,245,0.28)' }}>Launch App <ArrowRight className="w-4 h-4" /></button>
        </div>
        <button className="lg:hidden text-[#17152B]" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
      </div>
      {open && (
        <div className="lg:hidden border-t border-[#EAE7F2] bg-white px-6 py-4 space-y-1">
          {[['Digifi Freight', '/freight'], ['Digifi Twin', '/twin'], ['Platform', '/platform'], ['Research', '#core'], ['Company', '#company']].map(([l, p]) => (
            <button key={l} onClick={go(p)} className="block w-full text-left py-2.5 font-semibold text-[#334155]">{l}</button>
          ))}
          <div className="flex gap-3 pt-2">
            <a href={DEMO} className="flex-1 text-center px-4 h-11 inline-flex items-center justify-center rounded-xl border border-[#EAE7F2] font-semibold">Book a Demo</a>
            <button onClick={go(APP)} className="flex-1 px-4 h-11 rounded-xl text-white font-semibold" style={{ background: GRAD }}>Launch App</button>
          </div>
        </div>
      )}
    </header>
  );
};

/* ------------------------------------------------ Platform illustration -- */
const PlatformStack: React.FC = () => {
  return (
    <div className="relative flex flex-col items-center justify-center select-none" style={{ perspective: 1000 }}>
      {/* glowing rings */}
      <div className="absolute bottom-0 w-[360px] h-[150px] pointer-events-none" aria-hidden
        style={{ background: 'radial-gradient(ellipse at center bottom, rgba(100,37,245,0.22), transparent 70%)' }} />
      <svg className="absolute bottom-2 w-[340px] h-[120px] pointer-events-none" viewBox="0 0 340 120" aria-hidden>
        {[0, 1, 2].map((i) => (
          <ellipse key={i} cx="170" cy="60" rx={60 + i * 50} ry={18 + i * 14} fill="none" stroke="#8B5CF6" strokeWidth="1" opacity={0.35 - i * 0.1} />
        ))}
      </svg>

      {/* floating logo tile (GSAP float applied from the page context) */}
      <div
        className="hero-logo-tile relative z-20 w-24 h-24 rounded-[22px] bg-white flex items-center justify-center mb-[-18px]"
        style={{ boxShadow: '0 18px 40px rgba(100,37,245,0.30)', border: '1px solid #EAE7F2' }}>
        <img src="/digifi_icon.png" alt="Digifi AI" className="w-14 h-14 object-contain" />
      </div>

      {/* platform dais */}
      <div className="relative z-10 w-[420px] max-w-full rounded-[28px] px-6 pt-8 pb-6 text-white"
        style={{ background: 'linear-gradient(160deg, #7C3AED 0%, #5B3DF5 45%, #3b82f6 100%)', boxShadow: '0 30px 60px rgba(49,37,91,0.35)' }}>
        <div className="flex items-center justify-center gap-2 font-bold text-lg mb-4"><Box className="w-5 h-5" /> Digifi AI Platform</div>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="rounded-2xl bg-white/15 border border-white/20 p-3 backdrop-blur-sm">
            <div className="flex items-center gap-2"><TrainFront className="w-5 h-5" /><span className="font-bold text-sm">Digifi Freight</span></div>
            <div className="text-[11px] text-white/75 mt-0.5">Strategic Model</div>
          </div>
          <div className="rounded-2xl bg-white/15 border border-white/20 p-3 backdrop-blur-sm">
            <div className="flex items-center gap-2"><Layers className="w-5 h-5" /><span className="font-bold text-sm">Digifi Twin</span></div>
            <div className="text-[11px] text-white/75 mt-0.5">Operational Twin</div>
          </div>
        </div>
        <div className="rounded-2xl bg-white/10 border border-white/15 py-2.5 flex items-center justify-center gap-2 text-sm font-semibold">
          <Database className="w-4 h-4" /> Shared Data, Models &amp; AI Agents
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------- Problem cards --- */
const Feature: React.FC<{ icon: React.ReactNode; children: React.ReactNode }> = ({ icon, children }) => (
  <div className="flex items-center gap-3 py-2">
    <span className="text-[#6425F5]">{icon}</span>
    <span className="text-[#334155] font-medium">{children}</span>
  </div>
);

const ProblemCard: React.FC<{ side: 'L' | 'R'; n: string; badgeIcon: React.ReactNode; title: string; features: { icon: React.ReactNode; t: string }[]; cta: string; onCta: () => void }> = ({ n, badgeIcon, title, features, cta, onCta }) => (
  <div className="rounded-[26px] border border-[#EAE7F2] bg-white/80 backdrop-blur-sm p-7" style={{ boxShadow: '0 20px 50px rgba(23,21,43,0.06)' }}>
    <div className="flex items-center gap-3 mb-4">
      <span className="text-[#6425F5]">{badgeIcon}</span>
      <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: '#EDE9FE', color: '#4325C7' }}>{n}</span>
    </div>
    <h3 className="text-[1.35rem] leading-snug font-extrabold text-[#17152B] mb-5">{title}</h3>
    <div className="space-y-1">
      {features.map((f) => <Feature key={f.t} icon={f.icon}>{f.t}</Feature>)}
    </div>
    <button onClick={onCta} className="mt-6 inline-flex items-center gap-2 font-semibold" style={{ color: '#6425F5' }}>{cta} <ArrowRight className="w-4 h-4" /></button>
  </div>
);

/* ------------------------------------------------------------- Sections -- */
const SectionHead: React.FC<{ eyebrow: string; title: string; sub?: string }> = ({ eyebrow, title, sub }) => (
  <div className="text-center max-w-2xl mx-auto mb-12">
    <span className="inline-block px-3.5 py-1.5 rounded-full text-[13px] font-bold mb-4" style={{ background: '#EDE9FE', color: '#4325C7' }}>{eyebrow}</span>
    <h2 className="text-[2.2rem] leading-tight font-extrabold text-[#17152B] mb-3">{title}</h2>
    {sub && <p className="text-[#64748B] text-lg leading-relaxed">{sub}</p>}
  </div>
);

// Reveal-on-scroll: marked with data-reveal; the page-level GSAP context picks
// these up with a single ScrollTrigger.batch (staggered fade + rise).
const Reveal: React.FC<{ children: React.ReactNode; delay?: number }> = ({ children }) => (
  <div data-reveal>{children}</div>
);

const Pillars: React.FC<{ title: string; points: string[]; icon: React.ReactNode; onCta?: () => void; cta?: string }> = ({ title, points, icon, onCta, cta }) => (
  <div className="rounded-[26px] border border-[#EAE7F2] bg-white p-8" style={{ boxShadow: '0 20px 50px rgba(23,21,43,0.05)' }}>
    <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white mb-5" style={{ background: GRAD }}>{icon}</div>
    <h3 className="text-2xl font-extrabold text-[#17152B] mb-4">{title}</h3>
    <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5 mb-6">
      {points.map((p) => <div key={p} className="flex items-center gap-2.5 text-[#334155]"><CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: '#16A36A' }} />{p}</div>)}
    </div>
    {cta && onCta && <button onClick={onCta} className="inline-flex items-center gap-2 font-semibold" style={{ color: '#6425F5' }}>{cta} <ArrowRight className="w-4 h-4" /></button>}
  </div>
);

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add(
        { reduce: '(prefers-reduced-motion: reduce)', normal: '(prefers-reduced-motion: no-preference)' },
        (c) => {
          const reduce = c.conditions!.reduce;
          const reveals = gsap.utils.toArray<HTMLElement>('[data-reveal]');

          if (reduce) {
            gsap.set('.hero-badge, .hero-title, .hero-sub, .hero-col-l, .hero-center, .hero-col-r, .hero-outcome', { autoAlpha: 1, clearProps: 'transform' });
            gsap.set(reveals, { autoAlpha: 1 });
            return;
          }

          // Hero intro — one orchestrated timeline (gsap-core: prefer timelines over delay chains).
          gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.7 } })
            .from('.hero-badge', { autoAlpha: 0, y: 16 })
            .from('.hero-title', { autoAlpha: 0, y: 26 }, '-=0.45')
            .from('.hero-sub', { autoAlpha: 0, y: 18 }, '-=0.5')
            .from('.hero-col-l', { autoAlpha: 0, x: -40 }, '-=0.3')
            .from('.hero-center', { autoAlpha: 0, scale: 0.9, ease: 'back.out(1.5)' }, '<0.1')
            .from('.hero-col-r', { autoAlpha: 0, x: 40 }, '<')
            .from('.hero-outcome', { autoAlpha: 0, y: 22 }, '-=0.3');

          // Gentle continuous float on the logo tile (starts after the intro settles).
          gsap.to('.hero-logo-tile', { y: -10, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.2 });

          // Scroll reveals — hidden first (no flash), animated in on enter, staggered.
          gsap.set(reveals, { autoAlpha: 0, y: 30 });
          ScrollTrigger.batch(reveals, {
            start: 'top 88%',
            onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.09, overwrite: true }),
          });
          ScrollTrigger.refresh();
        }
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="min-h-screen overflow-x-hidden" style={{ background: 'linear-gradient(180deg, #F8F7FC 0%, #FFFFFF 40%)' }}>
      <Nav />

      {/* ---------------------------------------------------------- Hero */}
      <section className="relative max-w-[1400px] mx-auto px-6 pt-14 pb-10">
        {/* bg grid + dots */}
        <div className="absolute inset-0 pointer-events-none -z-10" aria-hidden
          style={{ backgroundImage: 'radial-gradient(#E6E2F5 1px, transparent 1px)', backgroundSize: '26px 26px', opacity: 0.5, maskImage: 'radial-gradient(ellipse at 50% 0%, black, transparent 75%)' }} />
        <div className="text-center">
          <span className="hero-badge inline-block px-4 py-2 rounded-full text-sm font-bold mb-6" style={{ background: '#fff', border: '1.5px solid #D9CEFB', color: '#4325C7' }}>Unified Freight Intelligence Platform</span>
          <h1 className="hero-title text-[2.3rem] sm:text-[3rem] leading-[1.06] font-black text-[#17152B] tracking-tight">
            One platform. Two problems.<br />
            <span style={{ background: GRAD, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>Plan the network. Run the port.</span>
          </h1>
          <p className="hero-sub mt-5 text-[#64748B] text-lg max-w-2xl mx-auto leading-relaxed">
            Digifi Freight models where India's export freight should move over the next decade. Digifi Twin decides what to do at the port in the next 72 hours.
          </p>
        </div>

        {/* 3-column composition */}
        <div className="grid lg:grid-cols-[1fr_auto_1fr] gap-8 items-center mt-14">
          <div className="hero-col-l">
            <ProblemCard side="L" n="Problem 1" badgeIcon={<TrendingUp className="w-6 h-6" />}
              title="Where should freight move and what infrastructure should India invest in?"
              features={[{ icon: <Layers className="w-5 h-5" />, t: 'Corridor & capacity planning' }, { icon: <BarChart3 className="w-5 h-5" />, t: 'Modal shift (road / rail / DFC)' }, { icon: <Leaf className="w-5 h-5" />, t: 'Cost, time and emissions impact' }]}
              cta="Explore Digifi Freight" onCta={() => navigate('/freight')} />
          </div>

          <div className="hero-center hidden lg:block">
            <PlatformStack />
          </div>

          <div className="hero-col-r">
            <ProblemCard side="R" n="Problem 2" badgeIcon={<Truck className="w-6 h-6" />}
              title="What is happening operationally, what could go wrong, and how to respond?"
              features={[{ icon: <Activity className="w-5 h-5" />, t: 'Port & terminal congestion' }, { icon: <TriangleAlert className="w-5 h-5" />, t: 'Disruption & delay scenarios' }, { icon: <SlidersHorizontal className="w-5 h-5" />, t: 'Real-time resource optimisation' }]}
              cta="Explore Digifi Twin" onCta={() => navigate('/twin')} />
          </div>
        </div>

        {/* mobile platform */}
        <div className="lg:hidden mt-10 flex justify-center"><PlatformStack /></div>

        {/* outcome bar */}
        <div
          className="hero-outcome mt-14 rounded-[26px] border border-[#EAE7F2] bg-white px-6 py-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-4" style={{ boxShadow: '0 20px 50px rgba(23,21,43,0.06)' }}>
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-white text-sm font-bold" style={{ background: GRAD }}><Target className="w-4 h-4" /> Outcomes</span>
          {[{ i: <Rocket className="w-5 h-5" />, t: 'Higher export throughput' }, { i: <Database className="w-5 h-5" />, t: 'Lower logistics cost' }, { i: <Leaf className="w-5 h-5" style={{ color: '#16A36A' }} />, t: 'Lower emissions' }, { i: <ShieldCheck className="w-5 h-5" />, t: 'More resilient supply chains' }].map((o, i) => (
            <div key={o.t} className="flex items-center gap-2.5 text-[#334155] font-semibold">
              {i > 0 && <span className="hidden sm:block w-px h-6 bg-[#EAE7F2] mr-5" />}
              <span className="text-[#6425F5]">{o.i}</span>{o.t}
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------- A: Two connected problems */}
      <section id="freight" className="max-w-[1200px] mx-auto px-6 py-20">
        <Reveal><SectionHead eyebrow="Two connected problems" title="Strategic planning and operational reality — one platform" sub="Digifi Freight answers where freight should move over years; Digifi Twin answers what to do in the next 72 hours. Same data, same AI core." /></Reveal>
        <div className="grid md:grid-cols-2 gap-6">
          <Reveal delay={0.05}><Pillars title="Digifi Freight" icon={<TrainFront className="w-7 h-7" />} points={['Long-term freight planning', 'Demand modelling', 'OD estimation', 'Mode choice', 'Network assignment', 'Investment scenarios']} cta="Open Freight" onCta={() => navigate('/freight')} /></Reveal>
          <Reveal delay={0.1}><Pillars title="Digifi Twin" icon={<Layers className="w-7 h-7" />} points={['Port operations', 'Container movement', 'Terminal capacity', 'Truck & rail coordination', 'Disruption simulation', 'Operational optimisation']} cta="Open Twin" onCta={() => navigate('/twin')} /></Reveal>
        </div>
      </section>

      {/* ------------------------------------------- B: Shared intelligence core */}
      <section id="core" className="py-20" style={{ background: '#F8F7FC' }}>
        <div className="max-w-[1200px] mx-auto px-6">
          <Reveal><SectionHead eyebrow="One shared core" title="Built once, used by both products" /></Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[{ i: <Database className="w-6 h-6" />, t: 'Shared data layer' }, { i: <Bot className="w-6 h-6" />, t: 'Agent orchestration' }, { i: <FileText className="w-6 h-6" />, t: 'Document extraction' }, { i: <MapPin className="w-6 h-6" />, t: 'Maps & geocoding' }, { i: <GitBranch className="w-6 h-6" />, t: 'Simulation engine' }, { i: <CheckCircle2 className="w-6 h-6" />, t: 'Model validation' }, { i: <ShieldCheck className="w-6 h-6" />, t: 'Human approval' }, { i: <Box className="w-6 h-6" />, t: 'Platform APIs' }].map((c, i) => (
              <Reveal key={c.t} delay={i * 0.03}>
                <div className="rounded-2xl border border-[#EAE7F2] bg-white p-6 h-full">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ background: '#EDE9FE', color: '#6425F5' }}>{c.i}</div>
                  <div className="font-bold text-[#17152B]">{c.t}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------- C/D: Product deep sections */}
      <section id="twin" className="max-w-[1200px] mx-auto px-6 py-20 grid md:grid-cols-2 gap-6">
        <Reveal><Pillars title="Digifi Freight — Strategic modelling" icon={<TrainFront className="w-7 h-7" />} points={['Freight demand', 'OD matrix', 'Modal share', 'Network assignment', 'Infrastructure investment', 'Scenario comparison']} cta="Explore Digifi Freight" onCta={() => navigate('/freight')} /></Reveal>
        <Reveal delay={0.08}><Pillars title="Digifi Twin — Operational digital twin" icon={<Layers className="w-7 h-7" />} points={['Port & terminal operations', 'Container lifecycle', 'Capacity management', 'Evacuation planning', 'Disruption simulation', 'Operational optimisation']} cta="Explore Digifi Twin" onCta={() => navigate('/twin')} /></Reveal>
      </section>

      {/* ------------------------------------------- E: How it works */}
      <section className="py-20" style={{ background: '#F8F7FC' }}>
        <div className="max-w-[1200px] mx-auto px-6">
          <Reveal><SectionHead eyebrow="How it works" title="From data to approved decisions in six steps" /></Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {['Connect data', 'Build the network', 'Analyse freight', 'Simulate scenarios', 'Optimise decisions', 'Review & approve'].map((s, i) => (
              <Reveal key={s} delay={i * 0.04}>
                <div className="rounded-2xl border border-[#EAE7F2] bg-white p-6 flex items-center gap-4 h-full">
                  <span className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold shrink-0" style={{ background: GRAD }}>{i + 1}</span>
                  <span className="font-bold text-[#17152B]">{s}</span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------- F: Final CTA */}
      <section id="company" className="max-w-[1100px] mx-auto px-6 py-20">
        <Reveal>
          <div className="rounded-[32px] p-10 sm:p-14 text-center text-white relative overflow-hidden" style={{ background: GRAD }}>
            <h2 className="text-[2.2rem] sm:text-[2.8rem] font-black leading-tight mb-4">Run a scenario on your corridor.</h2>
            <p className="text-white/85 text-lg max-w-2xl mx-auto mb-8">Open the platform and model a freight corridor or a port evacuation. No sign-up.</p>
            <div className="flex flex-wrap justify-center gap-4">
              <a href={DEMO} className="px-7 h-13 inline-flex items-center rounded-xl bg-white text-[#4325C7] font-bold py-3.5">Book a Demo</a>
              <button onClick={() => navigate(APP)} className="px-7 h-13 inline-flex items-center gap-2 rounded-xl bg-white/15 border border-white/30 text-white font-bold py-3.5 backdrop-blur-sm">Launch Digifi AI <ArrowRight className="w-4 h-4" /></button>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ------------------------------------------- Footer */}
      <footer className="border-t border-[#EAE7F2] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 py-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img src="/digifi_icon.png" alt="Digifi" className="w-8 h-8 object-contain" />
            <span className="font-extrabold text-[#17152B]">Digifi AI</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-sm text-[#64748B]">
            <button onClick={() => navigate('/freight')} className="hover:text-[#17152B]">Freight</button>
            <button onClick={() => navigate('/twin')} className="hover:text-[#17152B]">Twin</button>
            <button onClick={() => navigate('/platform')} className="hover:text-[#17152B]">Platform</button>
            <a href="https://github.com/Aakashdeep-Srivastava/digifi-ai" className="hover:text-[#17152B]">GitHub</a>
          </div>
          <span className="text-sm text-[#94A3B8]">© 2026 Digifi AI · Xphora AI Technology Pvt Ltd · Made in India 🇮🇳</span>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
