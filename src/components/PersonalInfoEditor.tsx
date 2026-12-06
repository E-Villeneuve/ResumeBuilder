import { Plus, X } from 'lucide-react';
import { move, uid } from '../model';
import type { PersonalInfo, Update } from '../types';
import { HideToggle } from './HideToggle';
import { DragHandle, SortableItem, SortableList } from './Sortable';

const FIELDS: { key: 'name' | 'location' | 'phone' | 'email'; label: string; placeholder: string }[] = [
  { key: 'name', label: 'Full name', placeholder: 'Jane Doe' },
  { key: 'location', label: 'Location', placeholder: 'City, Province' },
  { key: 'phone', label: 'Phone', placeholder: '(555) 123-4567' },
  { key: 'email', label: 'Email', placeholder: 'you@example.com' },
];

export function PersonalInfoEditor({ personal, update }: { personal: PersonalInfo; update: Update }) {
  return (
    <div className="card-body">
      <div className="field-grid">
        {FIELDS.map((f) => (
          <label key={f.key} className={`field${f.key === 'name' ? ' span-2' : ''}`} data-reveal={`personal:${f.key}`}>
            <span>{f.label}</span>
            <input
              value={personal[f.key]}
              placeholder={f.placeholder}
              onChange={(e) =>
                update((d) => {
                  d.personal[f.key] = e.target.value;
                }, `personal:${f.key}`)
              }
            />
          </label>
        ))}
      </div>

      <div className="subheading">Links</div>
      <SortableList items={personal.links} onMove={(from, to) => update((d) => move(d.personal.links, from, to))}>
        {(link) => (
          <SortableItem key={link.id} id={link.id} reveal={link.id} className={`link-row${link.hidden ? ' is-hidden' : ''}`}>
            <DragHandle size={14} />
            <input
              className="link-label"
              value={link.label}
              placeholder="Label"
              onChange={(e) =>
                update((d) => {
                  d.personal.links.find((l) => l.id === link.id)!.label = e.target.value;
                }, `${link.id}:label`)
              }
            />
            <input
              className="link-url"
              value={link.url}
              placeholder="https://…"
              onChange={(e) =>
                update((d) => {
                  d.personal.links.find((l) => l.id === link.id)!.url = e.target.value;
                }, `${link.id}:url`)
              }
            />
            <HideToggle
              hidden={link.hidden}
              size={14}
              what="link"
              onToggle={() =>
                update((d) => {
                  const l = d.personal.links.find((l) => l.id === link.id)!;
                  l.hidden = !l.hidden;
                })
              }
            />
            <button
              type="button"
              className="icon-btn subtle"
              title="Remove link"
              onClick={() =>
                update((d) => {
                  d.personal.links = d.personal.links.filter((l) => l.id !== link.id);
                })
              }
            >
              <X size={14} />
            </button>
          </SortableItem>
        )}
      </SortableList>
      <button
        type="button"
        className="add-inline"
        onClick={() =>
          update((d) => {
            d.personal.links.push({ id: uid(), label: '', url: '' });
          })
        }
      >
        <Plus size={14} /> Add link
      </button>
    </div>
  );
}
