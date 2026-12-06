import { ChevronDown, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SECTION_PRESETS, move, newSection } from '../model';
import type { Resume, RevealTarget, Update } from '../types';
import { PersonalInfoEditor } from './PersonalInfoEditor';
import { SectionCard } from './SectionCard';
import { SortableItem, SortableList } from './Sortable';

const KIND_LABEL = { paragraph: 'Text', entries: 'Entries', list: 'List', skills: 'Skills' } as const;

interface Props {
  resume: Resume;
  update: Update;
  reveal: RevealTarget | null;
  /** Called once a reveal has been handled, so it isn't repeated when the editor remounts. */
  onRevealed: () => void;
}

export function Editor({ resume, update, reveal, onRevealed }: Props) {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Something was clicked in the preview: open its card, then scroll to the most specific match
  useEffect(() => {
    if (!reveal) return;
    const [top] = reveal.ids;
    setOpen((s) => (s.has(top) ? s : new Set(s).add(top)));
    const t = window.setTimeout(() => {
      onRevealed();
      const root = rootRef.current;
      if (!root) return;
      for (const id of [...reveal.ids].reverse()) {
        const el = root.querySelector<HTMLElement>(`[data-reveal="${CSS.escape(id)}"]`);
        if (!el) continue;
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        el.classList.remove('reveal-flash');
        void el.offsetWidth; // restart the animation
        el.classList.add('reveal-flash');
        break;
      }
    }, 30);
    return () => window.clearTimeout(t);
  }, [reveal]);

  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const addSection = (preset: (typeof SECTION_PRESETS)[number]) => {
    const s = newSection(preset.kind, preset.title, { bulleted: preset.bulleted ?? true });
    update((d) => {
      d.sections.push(s);
    });
    setOpen((o) => new Set(o).add(s.id));
    setMenuOpen(false);
  };

  return (
    <div className="editor" ref={rootRef}>
      <div data-reveal="personal" className={`card${open.has('personal') ? ' open' : ''}`}>
        <div className="card-header">
          <button type="button" className="card-title no-handle" onClick={() => toggle('personal')}>
            Personal Info
          </button>
          <button
            type="button"
            className={`icon-btn chevron${open.has('personal') ? ' up' : ''}`}
            onClick={() => toggle('personal')}
          >
            <ChevronDown size={18} />
          </button>
        </div>
        {open.has('personal') && <PersonalInfoEditor personal={resume.personal} update={update} />}
      </div>

      <SortableList
        className="section-list"
        items={resume.sections}
        onMove={(from, to) => update((d) => move(d.sections, from, to))}
      >
        {(section) => (
          <SortableItem key={section.id} id={section.id}>
            <SectionCard
              section={section}
              open={open.has(section.id)}
              onToggle={() => toggle(section.id)}
              onDelete={() =>
                update((d) => {
                  d.sections = d.sections.filter((s) => s.id !== section.id);
                })
              }
              update={update}
              reveal={reveal}
            />
          </SortableItem>
        )}
      </SortableList>

      <div className="add-section" ref={menuRef}>
        <button type="button" className="add-section-btn" onClick={() => setMenuOpen((m) => !m)}>
          <Plus size={18} /> Add section
        </button>
        {menuOpen && (
          <div className="menu">
            {SECTION_PRESETS.map((p) => (
              <button type="button" key={p.label} onClick={() => addSection(p)}>
                <span>{p.label}</span>
                <span className="menu-kind">{KIND_LABEL[p.kind]}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
