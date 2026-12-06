import { Check, ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cloneWithNewIds, findSection, move, newEntry } from '../model';
import type { RevealTarget, Section, Update } from '../types';
import { AutoTextarea } from './AutoTextarea';
import { BulletList } from './BulletList';
import { EntryCard } from './EntryCard';
import { HideToggle } from './HideToggle';
import { SkillsEditor } from './SkillsEditor';
import { DragHandle, SortableItem, SortableList } from './Sortable';

interface Props {
  section: Section;
  open: boolean;
  onToggle: () => void;
  onDelete: () => void;
  update: Update;
  reveal: RevealTarget | null;
}

export function SectionCard({ section, open, onToggle, onDelete, update, reveal }: Props) {
  const [renaming, setRenaming] = useState(false);
  // Entries start expanded only when newly added, to keep long sections tidy
  const [openEntries, setOpenEntries] = useState<Set<string>>(
    () => new Set(section.entries.length === 1 ? [section.entries[0].id] : []),
  );
  const toggleEntry = (id: string) =>
    setOpenEntries((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const sid = section.id;

  // Clicking an entry's text in the preview opens that entry here
  useEffect(() => {
    if (!reveal || reveal.ids[0] !== sid || !reveal.ids[1]) return;
    const eid = reveal.ids[1];
    if (section.entries.some((e) => e.id === eid)) setOpenEntries((s) => (s.has(eid) ? s : new Set(s).add(eid)));
  }, [reveal]);

  const addEntry = () => {
    const e = newEntry();
    update((d) => {
      findSection(d, sid).entries.push(e);
    });
    setOpenEntries((s) => new Set(s).add(e.id));
  };

  return (
    <div data-reveal={sid} className={`card section-card${open ? ' open' : ''}${section.hidden ? ' is-hidden' : ''}`}>
      <div className="card-header">
        <DragHandle />
        {renaming ? (
          <input
            className="title-input"
            autoFocus
            value={section.title}
            onChange={(e) =>
              update((d) => {
                findSection(d, sid).title = e.target.value;
              }, `${sid}:title`)
            }
            onBlur={() => setRenaming(false)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === 'Escape') && setRenaming(false)}
          />
        ) : (
          <button type="button" className="card-title" onClick={onToggle}>
            {section.title || 'Untitled section'}
            {section.hidden && <span className="hidden-pill">Hidden</span>}
          </button>
        )}
        <HideToggle
          hidden={section.hidden}
          subtle={false}
          size={18}
          what="section"
          onToggle={() =>
            update((d) => {
              const s = findSection(d, sid);
              s.hidden = !s.hidden;
            })
          }
        />
        <button
          type="button"
          className="icon-btn"
          onMouseDown={(e) => renaming && e.preventDefault()}
          onClick={() => setRenaming((r) => !r)}
          title="Rename section"
        >
          {renaming ? <Check size={18} /> : <Pencil size={18} />}
        </button>
        <button type="button" className="icon-btn" onClick={onDelete} title="Delete section">
          <Trash2 size={18} />
        </button>
        <button type="button" className={`icon-btn chevron${open ? ' up' : ''}`} onClick={onToggle}>
          <ChevronDown size={18} />
        </button>
      </div>

      {open && (
        <div className="card-body">
          {section.kind === 'paragraph' && (
            <AutoTextarea
              className="paragraph-input"
              value={section.text}
              placeholder="Write a short paragraph…"
              onChange={(v) =>
                update((d) => {
                  findSection(d, sid).text = v;
                }, `${sid}:text`)
              }
            />
          )}

          {section.kind === 'entries' && (
            <>
              <SortableList
                className="entry-list"
                items={section.entries}
                onMove={(from, to) => update((d) => move(findSection(d, sid).entries, from, to))}
              >
                {(entry, i) => (
                  <SortableItem key={entry.id} id={entry.id}>
                    <EntryCard
                      sectionId={sid}
                      entry={entry}
                      open={openEntries.has(entry.id)}
                      onToggle={() => toggleEntry(entry.id)}
                      onDuplicate={() => {
                        const copy = cloneWithNewIds(entry);
                        update((d) => {
                          findSection(d, sid).entries.splice(i + 1, 0, copy);
                        });
                        setOpenEntries((s) => new Set(s).add(copy.id));
                      }}
                      onDelete={() =>
                        update((d) => {
                          const list = findSection(d, sid).entries;
                          list.splice(
                            list.findIndex((e) => e.id === entry.id),
                            1,
                          );
                        })
                      }
                      update={update}
                    />
                  </SortableItem>
                )}
              </SortableList>
              <button type="button" className="add-block" onClick={addEntry}>
                <Plus size={16} /> Add entry
              </button>
            </>
          )}

          {section.kind === 'list' && (
            <>
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={section.bulleted}
                  onChange={(e) =>
                    update((d) => {
                      findSection(d, sid).bulleted = e.target.checked;
                    })
                  }
                />
                Show bullets
              </label>
              <BulletList
                bullets={section.items}
                getList={(d) => findSection(d, sid).items}
                update={update}
                bulleted={section.bulleted}
                placeholder="**Label**: item, item, item"
                addLabel="Add line"
              />
            </>
          )}
          {section.kind === 'skills' && <SkillsEditor section={section} update={update} />}

          {section.kind !== 'skills' && <p className="hint">
            Tip: wrap text in <code>**double asterisks**</code> for bold, <code>*single*</code> for italic.
          </p>}
        </div>
      )}
    </div>
  );
}
