/** Hidden items stay in the editor but are left off the page. */
export interface Hideable {
  hidden?: boolean;
}

export interface Bullet extends Hideable {
  id: string;
  text: string;
}

export interface Entry extends Hideable {
  id: string;
  title: string; // e.g. company / school / project name (bold, left)
  date: string; // right-aligned on the first line
  subtitle: string; // e.g. role / degree (italic, left)
  location: string; // right-aligned on the second line
  bullets: Bullet[];
}

/**
 * paragraph – a block of text (e.g. Summary)
 * entries   – titled entries with dates and bullet points (Education, Experience, Projects)
 * list      – a simple list of lines, bulleted or not (References)
 * skills    – labelled groups of skill chips (Skills)
 */
export type SectionKind = 'paragraph' | 'entries' | 'list' | 'skills';

export interface SkillGroup extends Hideable {
  id: string;
  label: string;
  skills: Bullet[];
}

export interface Section extends Hideable {
  id: string;
  kind: SectionKind;
  title: string;
  text: string; // paragraph
  entries: Entry[]; // entries
  items: Bullet[]; // list
  bulleted: boolean; // list
  groups: SkillGroup[]; // skills
}

export interface Link extends Hideable {
  id: string;
  label: string;
  url: string;
}

export interface PersonalInfo {
  name: string;
  location: string;
  phone: string;
  email: string;
  links: Link[];
}

/** A request to open and scroll to sidebar cards, outermost id first. `n` makes repeat clicks count. */
export interface RevealTarget {
  ids: string[];
  n: number;
}

export interface ResumeStyle {
  fontFamily: string;
  nameSize: number; // pt
  headingSize: number; // pt, section headers
  subheadingSize: number; // pt, entry title/subtitle rows
  fontSize: number; // pt, point and paragraph text
  lineHeight: number;
  margin: number; // inches
  sectionSpacing: number; // pt
  accentColor: string;
  pageSize: 'letter' | 'a4';
  fitToPage: boolean;
}

export interface Resume {
  id: string;
  docName: string;
  updatedAt: number;
  personal: PersonalInfo;
  sections: Section[];
  style: ResumeStyle;
}

/** One base resume plus any number of tailored copies made from it. */
export interface Library {
  base: Resume;
  resumes: Resume[]; // tailored copies
}

export const BASE_ID = 'base';

export type Update = (fn: (draft: Resume) => void, coalesceKey?: string) => void;
