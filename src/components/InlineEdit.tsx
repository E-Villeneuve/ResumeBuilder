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

/** Present when the resume preview can be edited in place. Absent = plain, read-only rendering. */
export interface EditApi {
  update: Update;
  /** Open and scroll to the sidebar card(s) for these ids (outermost first). */
  reveal: (ids: string[]) => void;
}
export const EditContext = createContext<EditApi | null>(null);

type Tag = 'span' | 'p' | 'li' | 'h1' | 'h2';

interface Props {
  value: string;
  /** Writes the new text into the draft resume. */
  set: (draft: Resume, text: string) => void;
  /** Undo coalescing key; use the same one as the matching sidebar field. */
  ckey: string;
  /** Sidebar ids to open when this field is clicked, outermost first. */
  reveal: string[];
  as?: Tag;
  className?: string;
  /** Render **bold** / *italic* markers (shown raw while editing). */
  rich?: boolean;
  /** Enter inserts a line break instead of finishing the edit. */
  multiline?: boolean;
  /** 'blur' saves only when editing ends, for text that's parsed (like a skill list). */
  commit?: 'input' | 'blur';
}

/** Turns a click position in the rendered (possibly bold/italic) text into an offset in the raw text. */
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
  // Skip the * markers, which aren't visible in the rendered text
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

/**
 * A piece of resume text. In the editable preview it highlights on hover, and clicking it
 * edits the text right on the page (and opens the matching card in the sidebar).
 */
export function InlineEdit({ value, set, ckey, reveal, as: Tag = 'span', className = '', rich, multiline, commit = 'input' }: Props) {
  const ctx = useContext(EditContext);
  const [editing, setEditing] = useState(false);
  const ref = useRef<HTMLElement | null>(null);
  const caret = useRef<number | null>(null);
  const shown = useRef(value); // text currently in the editable element

  // Switching to edit mode: fill in the raw text, focus, and put the caret where the user clicked
  useLayoutEffect(() => {
    const el = ref.current;
    if (!editing || !el) return;
    el.textContent = value;
    shown.current = value;
    el.focus({ preventScroll: true });
    placeCaret(el, caret.current ?? value.length);
    caret.current = null;
  }, [editing]);

  // The value changed from elsewhere (undo, the sidebar) while editing: show the new text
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
