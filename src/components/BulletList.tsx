import { Plus, X } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { move, newBullet } from '../model';
import type { Bullet, Resume, Update } from '../types';
import { AutoTextarea } from './AutoTextarea';
import { HideToggle } from './HideToggle';
import { DragHandle, SortableItem, SortableList } from './Sortable';

interface Props {
  bullets: Bullet[];
  /** Locates this list inside a resume draft. */
  getList: (d: Resume) => Bullet[];
  update: Update;
  bulleted?: boolean;
  placeholder?: string;
  addLabel?: string;
}

/**
 * Editable, reorderable list of points.
 * Enter splits a point into two, Backspace at the start merges into the previous one.
 */
export function BulletList({
  bullets,
  getList,
  update,
  bulleted = true,
  placeholder = 'Describe an accomplishment…',
  addLabel = 'Add point',
}: Props) {
  const refs = useRef(new Map<string, HTMLTextAreaElement>());
  const [focus, setFocus] = useState<{ id: string; caret: number } | null>(null);

  useEffect(() => {
    if (!focus) return;
    const el = refs.current.get(focus.id);
    if (el) {
      el.focus();
      const pos = Math.min(focus.caret, el.value.length);
      el.setSelectionRange(pos, pos);
    }
    setFocus(null);
  }, [focus, bullets]);

  const add = () => {
    const b = newBullet();
    update((d) => {
      getList(d).push(b);
    });
    setFocus({ id: b.id, caret: 0 });
  };

  const remove = (id: string) =>
    update((d) => {
      const list = getList(d);
      list.splice(
        list.findIndex((b) => b.id === id),
        1,
      );
    });

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>, b: Bullet, index: number) => {
    const el = e.currentTarget;
    const collapsed = el.selectionStart === el.selectionEnd;

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const before = el.value.slice(0, el.selectionStart);
      const after = el.value.slice(el.selectionEnd);
      const nb = newBullet(after);
      update((d) => {
        const list = getList(d);
        const i = list.findIndex((x) => x.id === b.id);
        list[i].text = before;
        list.splice(i + 1, 0, nb);
      });
      setFocus({ id: nb.id, caret: 0 });
    } else if (e.key === 'Backspace' && collapsed && el.selectionStart === 0 && index > 0) {
      e.preventDefault();
      const prev = bullets[index - 1];
      update((d) => {
        const list = getList(d);
        const i = list.findIndex((x) => x.id === b.id);
        list[i - 1].text += list[i].text;
        list.splice(i, 1);
      });
      setFocus({ id: prev.id, caret: prev.text.length });
    } else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      // Alt+↑ / Alt+↓ moves the point
      e.preventDefault();
      const to = index + (e.key === 'ArrowUp' ? -1 : 1);
      if (to < 0 || to >= bullets.length) return;
      update((d) => move(getList(d), index, to));
      setFocus({ id: b.id, caret: el.selectionStart });
    } else if (!e.altKey && e.key === 'ArrowUp' && collapsed && index > 0 && el.selectionStart === 0) {
      e.preventDefault();
      setFocus({ id: bullets[index - 1].id, caret: Infinity });
    } else if (!e.altKey && e.key === 'ArrowDown' && collapsed && index < bullets.length - 1 && el.selectionStart === el.value.length) {
      e.preventDefault();
      setFocus({ id: bullets[index + 1].id, caret: 0 });
    }
  };

  return (
    <div className="bullet-list">
      <SortableList items={bullets} onMove={(from, to) => update((d) => move(getList(d), from, to))}>
        {(b, i) => (
          <SortableItem key={b.id} id={b.id} reveal={b.id} className={`bullet-row${b.hidden ? ' is-hidden' : ''}`}>
            <DragHandle size={14} />
            {bulleted && <span className="bullet-dot">•</span>}
            <AutoTextarea
              inputRef={(el) => {
                if (el) refs.current.set(b.id, el);
                else refs.current.delete(b.id);
              }}
              value={b.text}
              placeholder={placeholder}
              onChange={(v) =>
                update((d) => {
                  const x = getList(d).find((x) => x.id === b.id);
                  if (x) x.text = v;
                }, `bullet:${b.id}`)
              }
              onKeyDown={(e) => onKeyDown(e, b, i)}
            />
            <HideToggle
              hidden={b.hidden}
              size={14}
              what="point"
              onToggle={() =>
                update((d) => {
                  const x = getList(d).find((x) => x.id === b.id);
                  if (x) x.hidden = !x.hidden;
                })
              }
            />
            <button type="button" className="icon-btn subtle" onClick={() => remove(b.id)} title="Delete point">
              <X size={14} />
            </button>
          </SortableItem>
        )}
      </SortableList>
      <button type="button" className="add-inline" onClick={add}>
        <Plus size={14} /> {addLabel}
      </button>
    </div>
  );
}
