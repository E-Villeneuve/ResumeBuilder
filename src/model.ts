import type { Bullet, Entry, Resume, Section, SectionKind, SkillGroup } from './types';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const newBullet = (text = ''): Bullet => ({ id: uid(), text });

export const newEntry = (partial: Partial<Entry> = {}): Entry => ({
  id: uid(),
  title: '',
  date: '',
  subtitle: '',
  location: '',
  bullets: [newBullet()],
  ...partial,
});

export const newSkillGroup = (label = '', skills: string[] = []): SkillGroup => ({
  id: uid(),
  label,
  skills: skills.map((s) => newBullet(s)),
});

export const newSection = (kind: SectionKind, title: string, partial: Partial<Section> = {}): Section => ({
  id: uid(),
  kind,
  title,
  text: '',
  entries: kind === 'entries' ? [newEntry()] : [],
  items: kind === 'list' ? [newBullet()] : [],
  bulleted: true,
  groups: kind === 'skills' ? [newSkillGroup()] : [],
  ...partial,
});

/** Move an array element in place (works on immer drafts). */
export function move<T>(arr: T[], from: number, to: number) {
  const [item] = arr.splice(from, 1);
  arr.splice(to, 0, item);
}

export const findSection = (d: Resume, id: string) => d.sections.find((s) => s.id === id)!;

export const findEntry = (d: Resume, sectionId: string, entryId: string) =>
  findSection(d, sectionId).entries.find((e) => e.id === entryId)!;

/** Deep-copy anything that has ids, giving every object a fresh id. */
export function cloneWithNewIds<T>(value: T): T {
  const copy = structuredClone(value) as unknown;
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      if (typeof o.id === 'string') o.id = uid();
      Object.values(o).forEach(walk);
    }
  };
  walk(copy);
  return copy as T;
}

export const SECTION_PRESETS: { label: string; kind: SectionKind; title: string; bulleted?: boolean }[] = [
  { label: 'Summary', kind: 'paragraph', title: 'Summary' },
  { label: 'Experience', kind: 'entries', title: 'Work Experience' },
  { label: 'Education', kind: 'entries', title: 'Education' },
  { label: 'Projects', kind: 'entries', title: 'Personal Projects' },
  { label: 'Skills', kind: 'skills', title: 'Skills' },
  { label: 'References', kind: 'list', title: 'References', bulleted: false },
  { label: 'Custom text', kind: 'paragraph', title: 'New Section' },
  { label: 'Custom entries', kind: 'entries', title: 'New Section' },
  { label: 'Custom list', kind: 'list', title: 'New Section' },
];

/** Split a typed or pasted string into individual skills. */
export const splitSkills = (text: string) =>
  text
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

/**
 * Bring older saved resumes up to date: fill in missing fields, and turn a
 * "**Label**: a, b, c" style Skills list into skill groups.
 */
export function migrateResume(r: Resume): Resume {
  return {
    ...r,
    sections: r.sections.map((s) => {
      const sec: Section = { ...s, groups: s.groups ?? [] };
      if (sec.kind === 'list' && /skill/i.test(sec.title) && sec.items.length) {
        const groups = sec.items
          .filter((b) => b.text.trim())
          .map((b) => {
            const m = b.text.match(/^\s*\*{0,2}([^:*]+?)\*{0,2}\s*:\s*(.*)$/);
            return m ? newSkillGroup(m[1].trim(), splitSkills(m[2])) : newSkillGroup('', splitSkills(b.text));
          });
        return { ...sec, kind: 'skills', groups, items: [] };
      }
      return sec;
    }),
  };
}
