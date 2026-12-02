import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Home, Layers, TrainFront, Database, Bot } from 'lucide-react';
import { TopBarActions } from './TopBarActions';
import { useScrolled } from './LayoutToggle';

const NAV = [
  { label: 'Home', path: '/platform', icon: Home },
  { label: 'Twin', path: '/twin', icon: Layers },
  { label: 'Freight', path: '/freight', icon: TrainFront },
  { label: 'Data', path: '/data', icon: Database },
  { label: 'Agents', path: '/agents', icon: Bot },
];

export const PlatformNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const scrolled = useScrolled(6);

  return (
    <header
      className={`sticky top-0 z-50 flex items-center justify-between px-5 sm:px-6 h-16 bg-white/75 backdrop-blur-xl transition-[box-shadow,background-color] duration-200 ${
        scrolled ? 'shadow-[0_1px_0_rgba(234,231,242,0.9),0_10px_28px_rgba(23,21,43,0.05)] bg-white/85' : ''
      }`}
    >
      <div className="flex items-center gap-5 min-w-0">
        <button
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          aria-label="Go back"
          title="Back"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#5B3DF5] shrink-0"
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={1.9} />
        </button>
        <button onClick={() => navigate('/')} title="Home" className="flex items-center gap-2.5 shrink-0">
          <img src="/digifi_icon.png" alt="digiFi" className="w-8 h-8 object-contain" />
          <span className="text-[1.12rem] font-extrabold tracking-tight text-[#172033]">digiFi AI</span>
        </button>

        <nav className="hidden md:flex items-center gap-0.5 ml-1">
          {NAV.map((item) => {
            const active =
              location.pathname === item.path ||
              (item.path !== '/platform' && location.pathname.startsWith(item.path));
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                aria-current={active ? 'page' : undefined}
                className={`group flex items-center gap-2 px-3.5 py-2 rounded-xl text-[0.92rem] font-semibold ${
                  active ? 'shadow-[0_1px_2px_rgba(67,37,199,0.12)]' : 'hover:bg-[#F3F1FB]'
                }`}
                style={active ? { background: '#EDE9FE', color: '#4325C7' } : { color: '#64748B' }}
                onMouseOver={(e) => { if (!active) e.currentTarget.style.color = '#4325C7'; }}
                onMouseOut={(e) => { if (!active) e.currentTarget.style.color = '#64748B'; }}
              >
                <item.icon className="w-[17px] h-[17px]" strokeWidth={active ? 2.2 : 1.9} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <TopBarActions />
    </header>
  );
};

export default PlatformNav;
