import { Check, HelpCircle, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { findSection, move, newBullet, newSkillGroup, splitSkills } from '../model';
import type { Resume, Section, SkillGroup, Update } from '../types';
import { HideToggle } from './HideToggle';
import { DragHandle, SortableItem, SortableList } from './Sortable';

const HELP =
  'Press Enter or type a comma to add a skill. Paste a comma-separated list to add several at once. Backspace in an empty box removes the last skill. Drag chips to reorder them. Click a skill to hide or show it on the resume.';

interface GroupProps {
  sectionId: string;
  group: SkillGroup;
  update: Update;
  autoEdit: boolean;
  onDelete: () => void;
}

function SkillGroupEditor({ sectionId, group, update, autoEdit, onDelete }: GroupProps) {
  const [renaming, setRenaming] = useState(autoEdit);
  const [draft, setDraft] = useState('');
  const gid = group.id;
  const getGroup = (d: Resume) => findSection(d, sectionId).groups.find((g) => g.id === gid)!;

  const addSkills = (names: string[]) => {
    if (!names.length) return;
    update((d) => {
      const g = getGroup(d);
      const existing = new Set(g.skills.map((s) => s.text.toLowerCase()));
      names.forEach((n) => {
        if (!existing.has(n.toLowerCase())) {
          g.skills.push(newBullet(n));
          existing.add(n.toLowerCase());
        }
      });
    });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === ';') {
      e.preventDefault();
      addSkills(splitSkills(draft));
      setDraft('');
    } else if (e.key === 'Backspace' && !draft && group.skills.length) {
      e.preventDefault();
      const last = group.skills[group.skills.length - 1];
      update((d) => {
        getGroup(d).skills.pop();
      });
      setDraft(last.text); // pull it back into the box so it can be edited
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text');
    if (/[,;\n]/.test(text)) {
      e.preventDefault();
      addSkills(splitSkills(draft + text));
      setDraft('');
    }
  };

  return (
    <div className={`skill-group${group.hidden ? ' is-hidden' : ''}`} data-reveal={gid}>
      <div className="skill-group-header">
        <DragHandle size={14} label="Drag to reorder group" />
        {renaming ? (
          <input
            className="skill-group-input"
            autoFocus
            value={group.label}
            placeholder="Group name, e.g. Programming Languages"
            onChange={(e) =>
              update((d) => {
                getGroup(d).label = e.target.value;
              }, `${gid}:label`)
            }
            onBlur={() => setRenaming(false)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === 'Escape') && setRenaming(false)}
          />
        ) : (
          <button type="button" className="skill-group-label" onClick={() => setRenaming(true)}>
            {group.label || <em className="muted">Unnamed group</em>}
            {group.hidden && <span className="hidden-pill">Hidden</span>}
          </button>
        )}
        <HideToggle
          hidden={group.hidden}
          what="skill group"
          onToggle={() =>
            update((d) => {
              const g = getGroup(d);
              g.hidden = !g.hidden;
            })
          }
        />
        <button
          type="button"
          className="icon-btn subtle"
          onMouseDown={(e) => renaming && e.preventDefault()}
          onClick={() => setRenaming((r) => !r)}
          title="Rename group"
        >
          {renaming ? <Check size={16} /> : <Pencil size={16} />}
        </button>
        <button type="button" className="icon-btn subtle" onClick={onDelete} title="Delete group">
          <Trash2 size={16} />
        </button>
      </div>

      <SortableList
        layout="wrap"
        className="chip-list"
        items={group.skills}
        onMove={(from, to) => update((d) => move(getGroup(d).skills, from, to))}
      >
        {(skill) => (
          <SortableItem key={skill.id} id={skill.id} className={`chip${skill.hidden ? ' is-hidden' : ''}`}>
            <DragHandle size={12} label="Drag to reorder skill" />
            <button
              type="button"
              className="chip-text"
              title={skill.hidden ? 'Hidden from the resume. Click to show' : 'Click to hide from the resume'}
              aria-pressed={!!skill.hidden}
              onClick={() =>
                update((d) => {
                  const s = getGroup(d).skills.find((s) => s.id === skill.id);
                  if (s) s.hidden = !s.hidden;
                })
              }
            >
              {skill.text}
            </button>
            <button
              type="button"
              className="chip-remove"
              title={`Remove ${skill.text}`}
              onClick={() =>
                update((d) => {
                  const g = getGroup(d);
                  g.skills = g.skills.filter((s) => s.id !== skill.id);
                })
              }
            >
              <X size={13} />
            </button>
          </SortableItem>
        )}
      </SortableList>

      <div className="skill-input">
        <input
          value={draft}
          placeholder="Add skill…"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onBlur={() => {
            addSkills(splitSkills(draft));
            setDraft('');
          }}
        />
        <span className="skill-help" title={HELP} aria-label={HELP}>
          <HelpCircle size={16} />
        </span>
      </div>
    </div>
  );
}

export function SkillsEditor({ section, update }: { section: Section; update: Update }) {
  const sid = section.id;
  const [newGroupId, setNewGroupId] = useState<string | null>(null);

  return (
    <>
      <SortableList
        className="skill-groups"
        items={section.groups}
        onMove={(from, to) => update((d) => move(findSection(d, sid).groups, from, to))}
      >
        {(group) => (
          <SortableItem key={group.id} id={group.id}>
            <SkillGroupEditor
              sectionId={sid}
              group={group}
              update={update}
              autoEdit={group.id === newGroupId}
              onDelete={() =>
                update((d) => {
                  const s = findSection(d, sid);
                  s.groups = s.groups.filter((g) => g.id !== group.id);
                })
              }
            />
          </SortableItem>
        )}
      </SortableList>
      <button
        type="button"
        className="add-block"
        onClick={() => {
          const g = newSkillGroup();
          update((d) => {
            findSection(d, sid).groups.push(g);
          });
          setNewGroupId(g.id);
        }}
      >
        <Plus size={16} /> Add skill group
      </button>
    </>
  );
}
