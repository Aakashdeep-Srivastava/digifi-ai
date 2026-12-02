import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Moon, Sun, LogOut, UserRound, Mail, Building2 } from 'lucide-react';

const BRAND = 'linear-gradient(110deg, #642DF5 0%, #315CEB 58%, #06B6D4 100%)';

/** Persisted dark mode. Applies the `dark` class on <html>; the global CSS
 *  (App.css) does the theme inversion. */
export function useDarkMode(): [boolean, () => void] {
  const [dark, setDark] = useState<boolean>(() => {
    try { return localStorage.getItem('digifi:dark') === '1'; } catch { return false; }
  });
  useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle('dark', dark);
    try { localStorage.setItem('digifi:dark', dark ? '1' : '0'); } catch { /* ignore */ }
  }, [dark]);
  return [dark, () => setDark((d) => !d)];
}

function useClickOutside<T extends HTMLElement>(onOut: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onOut(); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [onOut]);
  return ref;
}

const NOTIFS = [
  { t: 'Freight model run completed', d: 'JNPA → Dadri · rail-capacity scenario', time: 'just now', dot: '#16A36A', to: '/freight' },
  { t: 'WDFC complete end-to-end', d: 'Official baseline updated · 31 Mar 2026', time: '2h', dot: '#5B3DF5', to: '/data' },
  { t: 'Data gap flagged', d: 'Corridor OD tonnage not published (ULIP pending)', time: '1d', dot: '#E99A20', to: '/data' },
];

const NotificationBell: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(true);
  const navigate = useNavigate();
  const ref = useClickOutside<HTMLDivElement>(() => setOpen(false));
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-label="Notifications" aria-expanded={open}
        className="relative text-[#64748B] hover:text-[#172033] transition-colors">
        <Bell className="w-[22px] h-[22px]" strokeWidth={1.8} />
        {unread && <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full" style={{ background: '#5B3DF5' }} />}
      </button>
      {open && (
        <div className="menu-enter-r absolute right-0 top-full mt-3 w-[340px] rounded-2xl border border-[#E2E8F0] bg-white shadow-xl z-[70] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#F1F5F9]">
            <span className="font-bold text-[#172033]">Notifications</span>
            <button onClick={() => setUnread(false)} className="text-xs font-semibold text-[#5B3DF5] hover:underline">Mark all read</button>
          </div>
          <div className="max-h-[320px] overflow-y-auto">
            {NOTIFS.map((n, i) => (
              <button key={i} onClick={() => { setOpen(false); setUnread(false); navigate(n.to); }}
                className="w-full text-left flex gap-3 px-4 py-3 border-b border-[#F8FAFC] last:border-0 hover:bg-[#F8F7FC] transition-colors">
                <span className="mt-1.5 w-2 h-2 rounded-full shrink-0" style={{ background: n.dot }} />
                <div className="min-w-0">
                  <div className="text-[#172033] text-sm font-semibold">{n.t}</div>
                  <div className="text-[#64748B] text-xs leading-snug">{n.d}</div>
                  <div className="text-[#94A3B8] text-[11px] mt-0.5">{n.time}</div>
                </div>
              </button>
            ))}
          </div>
          <div className="px-4 py-2.5 text-center border-t border-[#F1F5F9]">
            <span className="text-xs text-[#94A3B8]">Illustrative activity feed</span>
          </div>
        </div>
      )}
    </div>
  );
};

const UserMenu: React.FC<{ dark: boolean; toggleDark: () => void }> = ({ dark, toggleDark }) => {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside<HTMLDivElement>(() => setOpen(false));
  const navigate = useNavigate();

  // Public demo — no auth provider. Sign out just clears any local state and
  // returns to the landing page.
  const signOut = () => {
    setOpen(false);
    try { localStorage.removeItem('digifi:session'); } catch { /* ignore */ }
    navigate('/');
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-label="Account" aria-expanded={open}
        className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold select-none ring-0 hover:ring-2 hover:ring-[#C7D2FE] transition-all"
        style={{ background: BRAND }}>AX</button>
      {open && (
        <div className="menu-enter-r absolute right-0 top-full mt-3 w-[280px] rounded-2xl border border-[#E2E8F0] bg-white shadow-xl z-[70] overflow-hidden">
          <div className="px-4 py-4 border-b border-[#F1F5F9]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ background: BRAND }}>AX</div>
              <div className="min-w-0">
                <div className="font-bold text-[#172033] text-sm truncate">Aakashdeep Srivastava</div>
                <div className="text-[#64748B] text-xs truncate">Owner · Digifi AI</div>
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center gap-2 text-[#64748B] text-xs"><Building2 className="w-3.5 h-3.5" /> Xphora AI Technology Pvt Ltd</div>
              <div className="flex items-center gap-2 text-[#64748B] text-xs"><Mail className="w-3.5 h-3.5" /> aakashdeep@xphoraai.com</div>
            </div>
          </div>
          <div className="p-1.5">
            <button onClick={toggleDark} className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-[#334155] hover:bg-[#F8F7FC] transition-colors">
              <span className="flex items-center gap-2.5">{dark ? <Moon className="w-4 h-4 text-[#5B3DF5]" /> : <Sun className="w-4 h-4 text-[#E99A20]" />} Dark mode</span>
              <span className="w-9 h-5 rounded-full p-0.5 transition-colors flex" style={{ background: dark ? '#5B3DF5' : '#CBD5E1', justifyContent: dark ? 'flex-end' : 'flex-start' }}>
                <span className="w-4 h-4 rounded-full bg-white" />
              </span>
            </button>
            <button onClick={() => { setOpen(false); navigate('/platform'); }} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[#334155] hover:bg-[#F8F7FC] transition-colors">
              <UserRound className="w-4 h-4 text-[#64748B]" /> Platform home
            </button>
            <button onClick={signOut} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[#DC4545] hover:bg-[#FEF2F2] transition-colors">
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/** Bell + avatar menu + dark-mode, shared across the platform nav and dashboard top bar. */
export const TopBarActions: React.FC<{ gap?: string }> = ({ gap = 'gap-5' }) => {
  const [dark, toggleDark] = useDarkMode();
  return (
    <div className={`flex items-center ${gap}`}>
      <NotificationBell />
      <UserMenu dark={dark} toggleDark={toggleDark} />
    </div>
  );
};

export default TopBarActions;
