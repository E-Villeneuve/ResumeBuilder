// hidden stuff stays in the editor but doesnt show on the resume
export interface Hideable {
  hidden?: boolean;
}

export interface Bullet extends Hideable {
  id: string;
  text: string;
}

export interface Entry extends Hideable {
  id: string;
  title: string; // company, school, etc
  date: string;
  subtitle: string; // job title or degree
  location: string;
  bullets: Bullet[];
}

// paragraph = summary, entries = jobs/school/projects, list = references, skills = skill groups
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

// n changes every click so clicking the same thing twice still works
export interface RevealTarget {
  ids: string[];
  n: number;
}

export interface ResumeStyle {
  fontFamily: string;
  nameSize: number; // pt
  headingSize: number; // pt
  subheadingSize: number; // pt
  fontSize: number; // pt, for bullet points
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

export interface Library {
  base: Resume;
  resumes: Resume[];
}

export const BASE_ID = 'base';

export type Update = (fn: (draft: Resume) => void, coalesceKey?: string) => void;
