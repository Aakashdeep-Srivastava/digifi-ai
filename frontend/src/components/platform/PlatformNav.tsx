import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { TopBarActions } from './TopBarActions';

const NAV = [
  { label: 'Home', path: '/platform' },
  { label: 'Twin', path: '/twin' },
  { label: 'Freight', path: '/freight' },
  { label: 'Data', path: '/data' },
  { label: 'Agents', path: '/agents' },
];

const BRAND_GRADIENT = 'linear-gradient(110deg, #642DF5 0%, #315CEB 58%, #06B6D4 100%)';

export const PlatformNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <header
      className="sticky top-0 z-50 flex items-center justify-between px-6 h-16 bg-white/90 backdrop-blur-sm border-b border-[#E2E8F0]"
    >
      <div className="flex items-center gap-6 min-w-0">
        <button
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          aria-label="Go back"
          title="Back"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#5B3DF5] transition-colors shrink-0"
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={1.9} />
        </button>
        <button
          onClick={() => navigate('/')}
          title="Home"
          className="flex items-center gap-2.5 shrink-0"
        >
          <img src="/digifi_icon.png" alt="digiFi" className="w-8 h-8 object-contain" />
          <span className="text-[1.15rem] font-extrabold tracking-tight text-[#172033]">digiFi AI</span>
        </button>

        <nav className="hidden md:flex items-center gap-1">
          {NAV.map((item) => {
            const active =
              location.pathname === item.path ||
              (item.path !== '/platform' && location.pathname.startsWith(item.path));
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`px-4 py-2 rounded-lg text-[0.95rem] font-semibold ${active ? '' : 'hover:bg-[#F3F1FB]'}`}
                style={
                  active
                    ? { background: '#EDE9FE', color: '#4325C7' }
                    : { color: '#64748B' }
                }
                onMouseOver={(e) => { if (!active) e.currentTarget.style.color = '#4325C7'; }}
                onMouseOut={(e) => { if (!active) e.currentTarget.style.color = '#64748B'; }}
              >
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
