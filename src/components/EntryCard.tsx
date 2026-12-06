import { ChevronDown, Copy, Trash2 } from 'lucide-react';
import { findEntry } from '../model';
import type { Entry, Update } from '../types';
import { BulletList } from './BulletList';
import { HideToggle } from './HideToggle';
import { DragHandle } from './Sortable';

interface Props {
  sectionId: string;
  entry: Entry;
  open: boolean;
  onToggle: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  update: Update;
}

const FIELDS: { key: 'title' | 'date' | 'subtitle' | 'location'; label: string; placeholder: string }[] = [
  { key: 'title', label: 'Title', placeholder: 'Company, school or project' },
  { key: 'date', label: 'Date', placeholder: 'May 2023 - Present' },
  { key: 'subtitle', label: 'Subtitle', placeholder: 'Role or degree' },
  { key: 'location', label: 'Location', placeholder: 'City, Country (optional)' },
];

export function EntryCard({ sectionId, entry, open, onToggle, onDuplicate, onDelete, update }: Props) {
  return (
    <div data-reveal={entry.id} className={`entry-card${open ? ' open' : ''}${entry.hidden ? ' is-hidden' : ''}`}>
      <div className="entry-header">
        <DragHandle size={14} />
        <button type="button" className="entry-summary" onClick={onToggle}>
          <span className="entry-title">{entry.title || <em className="muted">Untitled entry</em>}</span>
          {entry.date && <span className="entry-date">{entry.date}</span>}
        </button>
        <HideToggle
          hidden={entry.hidden}
          size={14}
          what="entry"
          onToggle={() =>
            update((d) => {
              const e = findEntry(d, sectionId, entry.id);
              e.hidden = !e.hidden;
            })
          }
        />
        <button type="button" className="icon-btn subtle" onClick={onDuplicate} title="Duplicate entry">
          <Copy size={14} />
        </button>
        <button type="button" className="icon-btn subtle" onClick={onDelete} title="Delete entry">
          <Trash2 size={14} />
        </button>
        <button type="button" className={`icon-btn subtle chevron${open ? ' up' : ''}`} onClick={onToggle}>
          <ChevronDown size={16} />
        </button>
      </div>

      {open && (
        <div className="entry-body">
          <div className="field-grid">
            {FIELDS.map((f) => (
              <label key={f.key} className="field" data-reveal={`${entry.id}:${f.key}`}>
                <span>{f.label}</span>
                <input
                  value={entry[f.key]}
                  placeholder={f.placeholder}
                  onChange={(e) =>
                    update((d) => {
                      findEntry(d, sectionId, entry.id)[f.key] = e.target.value;
                    }, `${entry.id}:${f.key}`)
                  }
                />
              </label>
            ))}
          </div>
          <BulletList
            bullets={entry.bullets}
            getList={(d) => findEntry(d, sectionId, entry.id).bullets}
            update={update}
          />
        </div>
      )}
    </div>
  );
}
