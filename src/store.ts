import { produce } from 'immer';
import { useCallback, useEffect, useRef, useState } from 'react';
import { migrateResume, uid } from './model';
import { defaultStyle, sampleResume } from './sampleData';
import { BASE_ID, type Library, type Resume, type ResumeStyle, type Update } from './types';

const LIBRARY_KEY = 'resume-builder:library:v1';
const ACTIVE_KEY = 'resume-builder:active';
const LEGACY_KEY = 'resume-builder:v1'; // single-resume format from before the library existed
const HISTORY_LIMIT = 200;
const COALESCE_MS = 1000;

export const BASE_NAME = 'Base Resume';

interface History {
  past: Library[];
  present: Library;
  future: Library[];
}

/** Fill in anything missing from an older or imported resume. */
export function normalizeResume(r: Partial<Resume>, id: string = r.id ?? uid()): Resume {
  const fallback = sampleResume();
  return migrateResume({
    ...fallback,
    ...r,
    id,
    updatedAt: r.updatedAt ?? Date.now(),
    style: normalizeStyle(r.style),
  } as Resume);
}

const half = (n: number) => Math.round(n * 2) / 2;

/** Older resumes had one font size; derive the separate sizes from it so they look the same. */
function normalizeStyle(style: Partial<ResumeStyle> = {}): ResumeStyle {
  const body = style.fontSize ?? defaultStyle.fontSize;
  return {
    ...defaultStyle,
    nameSize: half(body * 2.3),
    headingSize: half(body * 1.1),
    subheadingSize: body,
    ...style,
  };
}

const asBase = (r: Partial<Resume>) => ({ ...normalizeResume(r, BASE_ID), docName: BASE_NAME });

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function loadLibrary(): Library {
  const lib = readJson<Library>(LIBRARY_KEY);
  if (lib?.base) {
    return { base: asBase(lib.base), resumes: (lib.resumes ?? []).map((r) => normalizeResume(r)) };
  }
  // First run after the upgrade: the existing single resume becomes the base.
  const legacy = readJson<Resume>(LEGACY_KEY);
  return { base: asBase(legacy ?? sampleResume()), resumes: [] };
}

export const findResume = (lib: Library, id: string) =>
  id === BASE_ID ? lib.base : lib.resumes.find((r) => r.id === id);

/**
 * All resumes plus undo/redo for the open one. Consecutive edits sharing a
 * coalesceKey (e.g. typing in one field) collapse into a single undo step.
 * Switching resumes starts a fresh undo history.
 */
export function useLibrary() {
  const [history, setHistory] = useState<History>(() => ({ past: [], present: loadLibrary(), future: [] }));
  const [activeId, setActiveId] = useState<string>(() => {
    const saved = localStorage.getItem(ACTIVE_KEY) ?? BASE_ID;
    return findResume(history.present, saved) ? saved : BASE_ID;
  });
  const ref = useRef(history);
  const activeRef = useRef(activeId);
  const last = useRef<{ key?: string; time: number }>({ time: 0 });

  const commit = (h: History) => {
    ref.current = h;
    setHistory(h);
  };

  /** Replace the library and open a resume, discarding undo history. */
  const resetTo = (lib: Library, id: string) => {
    last.current = { time: 0 };
    activeRef.current = id;
    setActiveId(id);
    commit({ past: [], present: lib, future: [] });
  };

  const update: Update = useCallback((fn, coalesceKey) => {
    const h = ref.current;
    const id = activeRef.current;
    const current = findResume(h.present, id);
    if (!current) return;
    const edited = produce(current, fn);
    if (edited === current) return;

    const next = produce(h.present, (d) => {
      const stamped = { ...edited, updatedAt: Date.now() } as Resume;
      if (id === BASE_ID) d.base = stamped;
      else d.resumes[d.resumes.findIndex((r) => r.id === id)] = stamped;
    });

    const now = Date.now();
    const coalesce = !!coalesceKey && coalesceKey === last.current.key && now - last.current.time < COALESCE_MS;
    last.current = { key: coalesceKey, time: now };
    commit({
      past: coalesce ? h.past : [...h.past, h.present].slice(-HISTORY_LIMIT),
      present: next,
      future: [],
    });
  }, []);

  /** Replace the open resume's content wholesale (undoable), keeping its identity. */
  const replaceActive = useCallback(
    (r: Resume) =>
      update((d) => {
        const { id, docName } = d;
        Object.assign(d, structuredClone(r), { id, docName });
      }),
    [update],
  );

  const undo = useCallback(() => {
    const h = ref.current;
    if (!h.past.length) return;
    last.current = { time: 0 };
    commit({ past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] });
  }, []);

  const redo = useCallback(() => {
    const h = ref.current;
    if (!h.future.length) return;
    last.current = { time: 0 };
    commit({ past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) });
  }, []);

  const switchTo = useCallback((id: string) => {
    if (id === activeRef.current || !findResume(ref.current.present, id)) return;
    resetTo(ref.current.present, id);
  }, []);

  /** Add a tailored resume as a copy of `source` and open it. */
  const addCopy = useCallback((source: Resume, docName: string) => {
    const copy: Resume = { ...structuredClone(source), id: uid(), docName, updatedAt: Date.now() };
    const lib = ref.current.present;
    resetTo({ ...lib, resumes: [copy, ...lib.resumes] }, copy.id);
    return copy.id;
  }, []);

  const createFromBase = useCallback((docName = 'Untitled resume') => addCopy(ref.current.present.base, docName), [addCopy]);

  const duplicateActive = useCallback(() => {
    const lib = ref.current.present;
    const src = findResume(lib, activeRef.current)!;
    return addCopy(src, `${activeRef.current === BASE_ID ? 'Untitled resume' : src.docName} (copy)`);
  }, [addCopy]);

  const importResume = useCallback(
    (data: Partial<Resume>) => addCopy(normalizeResume(data), data.docName?.trim() || 'Imported resume'),
    [addCopy],
  );

  const deleteResume = useCallback((id: string) => {
    if (id === BASE_ID) return;
    const lib = ref.current.present;
    resetTo({ ...lib, resumes: lib.resumes.filter((r) => r.id !== id) }, BASE_ID);
  }, []);

  useEffect(() => {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(history.present));
  }, [history.present]);

  useEffect(() => {
    localStorage.setItem(ACTIVE_KEY, activeId);
  }, [activeId]);

  const library = history.present;
  return {
    library,
    activeId,
    active: findResume(library, activeId) ?? library.base,
    isBase: activeId === BASE_ID,
    update,
    replaceActive,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    switchTo,
    createFromBase,
    duplicateActive,
    importResume,
    deleteResume,
  };
}
