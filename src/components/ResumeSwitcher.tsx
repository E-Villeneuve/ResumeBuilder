import { Check, ChevronDown, Copy, FileText, Plus, Star, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BASE_ID, type Library, type Resume } from '../types';

export function timeAgo(t: number) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? '' : 's'} ago`;
  return new Date(t).toLocaleDateString();
}

interface Props {
  library: Library;
  activeId: string;
  onSwitch: (id: string) => void;
  onNew: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function ResumeSwitcher({ library, activeId, onSwitch, onNew, onDuplicate, onDelete }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isBase = activeId === BASE_ID;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const act = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  const item = (r: Resume, base = false) => (
    <button
      type="button"
      key={r.id}
      className={`switcher-item${r.id === activeId ? ' current' : ''}`}
      onClick={act(() => onSwitch(r.id))}
    >
      {base ? <Star size={15} /> : <FileText size={15} />}
      <span className="switcher-name">{r.docName || 'Untitled resume'}</span>
      <span className="switcher-meta">{timeAgo(r.updatedAt)}</span>
      {r.id === activeId && <Check size={15} className="switcher-check" />}
    </button>
  );

  const tailored = [...library.resumes].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <div className="switcher" ref={ref}>
      <button
        type="button"
        className={`icon-btn chevron${open ? ' up' : ''}`}
        onClick={() => setOpen((o) => !o)}
        title="Switch resume"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <ChevronDown size={18} />
      </button>
      {open && (
        <div className="switcher-menu" role="menu">
          {item(library.base, true)}
          <div className="menu-label">Tailored resumes</div>
          {tailored.length === 0 && <p className="menu-empty">None yet. Create one from your base resume.</p>}
          <div className="switcher-list">{tailored.map((r) => item(r))}</div>
          <div className="menu-sep" />
          <button type="button" className="switcher-action" onClick={act(onNew)}>
            <Plus size={15} /> New resume from base
          </button>
          <button type="button" className="switcher-action" onClick={act(onDuplicate)}>
            <Copy size={15} /> Duplicate this resume
          </button>
          {!isBase && (
            <button type="button" className="switcher-action danger" onClick={act(onDelete)}>
              <Trash2 size={15} /> Delete this resume
            </button>
          )}
        </div>
      )}
    </div>
  );
}
