import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import type { Resume, Update } from '../types';
import { RichText } from './RichText';

// null = not editable (just renders text)
export interface EditApi {
  update: Update;
  // opens the sidebar cards for these ids
  reveal: (ids: string[]) => void;
}
export const EditContext = createContext<EditApi | null>(null);

type Tag = 'span' | 'p' | 'li' | 'h1' | 'h2';

interface Props {
  value: string;
  // where to save the text
  set: (draft: Resume, text: string) => void;
  // same key as the sidebar input so undo groups them
  ckey: string;
  // section id, entry id, etc
  reveal: string[];
  as?: Tag;
  className?: string;
  // supports **bold** and *italic*
  rich?: boolean;
  // enter adds a new line instead of finishing
  multiline?: boolean;
  // 'blur' = only save at the end (used for skills)
  commit?: 'input' | 'blur';
}

// figure out where in the text the user clicked
function caretOffsetAt(el: HTMLElement, x: number, y: number, raw: string): number | null {
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  let node: Node | undefined;
  let offset = 0;
  if (doc.caretPositionFromPoint) {
    const p = doc.caretPositionFromPoint(x, y);
    node = p?.offsetNode;
    offset = p?.offset ?? 0;
  } else if (doc.caretRangeFromPoint) {
    const r = doc.caretRangeFromPoint(x, y);
    node = r?.startContainer;
    offset = r?.startOffset ?? 0;
  }
  if (!node || !el.contains(node)) return null;
  const range = document.createRange();
  range.setStart(el, 0);
  range.setEnd(node, offset);
  const rendered = range.toString().length;
  if (!raw.includes('*')) return rendered;
  // the *'s arent shown so skip them when counting
  let seen = 0;
  for (let i = 0; i < raw.length; i++) {
    if (seen >= rendered) return i;
    if (raw[i] !== '*') seen++;
  }
  return raw.length;
}

function placeCaret(el: HTMLElement, offset: number) {
  const node = el.firstChild;
  const sel = window.getSelection();
  if (!sel) return;
  const range = document.createRange();
  if (node) range.setStart(node, Math.min(offset, node.textContent?.length ?? 0));
  else range.setStart(el, 0);
  range.collapse(true);
  sel.removeAllRanges();
  sel.addRange(range);
}

// text on the resume that you can click and edit directly
export function InlineEdit({ value, set, ckey, reveal, as: Tag = 'span', className = '', rich, multiline, commit = 'input' }: Props) {
  const ctx = useContext(EditContext);
  const [editing, setEditing] = useState(false);
  const ref = useRef<HTMLElement | null>(null);
  const caret = useRef<number | null>(null);
  const shown = useRef(value); // whats in the box right now

  // when editing starts put the raw text in and move the cursor to where they clicked
  useLayoutEffect(() => {
    const el = ref.current;
    if (!editing || !el) return;
    el.textContent = value;
    shown.current = value;
    el.focus({ preventScroll: true });
    placeCaret(el, caret.current ?? value.length);
    caret.current = null;
  }, [editing]);

  // value changed somewhere else (undo etc) so update the box
  useEffect(() => {
    const el = ref.current;
    if (!editing || !el || value === shown.current || commit === 'blur') return;
    el.textContent = value;
    shown.current = value;
    placeCaret(el, value.length);
  }, [value, editing, commit]);

  if (!ctx) {
    return <Tag className={className || undefined}>{rich ? <RichText text={value} /> : value}</Tag>;
  }

  const read = () => {
    const text = ref.current?.innerText ?? '';
    return multiline ? text.replace(/\n$/, '') : text.replace(/\s*\n\s*/g, ' ');
  };

  const save = () => {
    const text = read();
    if (text === value) return;
    shown.current = text;
    ctx.update((d) => set(d, text), ckey);
  };

  if (!editing) {
    return (
      <Tag
        key="view"
        className={`ie ${className}`}
        tabIndex={0}
        onMouseDown={(e: MouseEvent<HTMLElement>) => {
          caret.current = caretOffsetAt(e.currentTarget, e.clientX, e.clientY, value);
        }}
        onFocus={() => {
          ctx.reveal(reveal);
          setEditing(true);
        }}
      >
        {rich ? <RichText text={value} /> : value}
      </Tag>
    );
  }

  return (
    <Tag
      key="edit"
      ref={(el: HTMLElement | null) => {
        ref.current = el;
      }}
      className={`ie editing ${className}`}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck
      onInput={() => commit === 'input' && save()}
      onBlur={() => {
        if (commit === 'blur') save();
        setEditing(false);
      }}
      onKeyDown={(e: KeyboardEvent<HTMLElement>) => {
        const finish = e.key === 'Escape' || (e.key === 'Enter' && (!multiline || e.ctrlKey || e.metaKey));
        if (finish) {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
    />
  );
}
