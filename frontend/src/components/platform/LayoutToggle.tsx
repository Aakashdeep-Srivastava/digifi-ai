import React from 'react';
import { Rows3, Columns3 } from 'lucide-react';

export type Orientation = 'horizontal' | 'vertical';

/** True once the window has scrolled past `threshold`px — for scroll-edge nav shadows
 *  (apple-design §12: scroll edge effects, not hard dividers). */
export function useScrolled(threshold = 6): boolean {
  const [scrolled, setScrolled] = React.useState(false);
  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);
  return scrolled;
}

/** State backed by localStorage so sidebar/widget-layout prefs persist across visits. */
export function usePersistedState<T>(key: string, initial: T): [T, (v: T) => void] {
  const [v, setV] = React.useState<T>(() => {
    try { const s = localStorage.getItem(key); return s ? (JSON.parse(s) as T) : initial; } catch { return initial; }
  });
  const set = (nv: T) => { setV(nv); try { localStorage.setItem(key, JSON.stringify(nv)); } catch { /* ignore */ } };
  return [v, set];
}

/** Two-button segmented control: lay widgets out side-by-side (horizontal) or stacked (vertical). */
export const LayoutToggle: React.FC<{ value: Orientation; onChange: (o: Orientation) => void; className?: string }> = ({ value, onChange, className }) => {
  const btn = (o: Orientation) => ({
    onClick: () => onChange(o),
    'aria-pressed': value === o,
    className: 'w-8 h-7 rounded-lg flex items-center justify-center transition-colors',
    style: value === o ? { background: '#fff', color: '#4325C7', boxShadow: '0 1px 2px rgba(0,0,0,0.06)' } : { color: '#94A3B8' },
  });
  return (
    <div className={`flex items-center gap-1 p-1 rounded-xl bg-[#F1F5F9] ${className || ''}`} role="group" aria-label="Widget layout">
      <button title="Side by side (horizontal)" {...btn('horizontal')}><Columns3 className="w-4 h-4" /></button>
      <button title="Stacked (vertical)" {...btn('vertical')}><Rows3 className="w-4 h-4" /></button>
    </div>
  );
};
