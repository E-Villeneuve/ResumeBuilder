import { newBullet, newEntry, newSection, newSkillGroup, uid } from './model';
import { BASE_ID, type Resume, type ResumeStyle } from './types';

export const defaultStyle: ResumeStyle = {
  fontFamily: '"Times New Roman", Times, serif',
  nameSize: 24,
  headingSize: 11.5,
  subheadingSize: 10.5,
  fontSize: 10.5,
  lineHeight: 1.2,
  margin: 0.5,
  sectionSpacing: 6,
  accentColor: '#000000',
  pageSize: 'letter',
  fitToPage: false,
};

const bullets = (...texts: string[]) => texts.map((t) => newBullet(t));

export function sampleResume(): Resume {
  return {
    id: BASE_ID,
    docName: 'Sample',
    updatedAt: Date.now(),
    personal: {
      name: 'John Doe',
      location: 'Somewhere, Earth',
      phone: '(123) 456-7890',
      email: 'john.doe@fakeexample.com',
      links: [
        { id: uid(), label: 'LinkedIn', url: 'https://linkedin.com/in/example' },
        { id: uid(), label: 'GitHub', url: 'https://github.com/example' },
        { id: uid(), label: 'Portfolio', url: 'https://example.com' },
      ],
    },
    sections: [
      newSection('paragraph', 'Summary', {
        text: 'Summary goes here.',
      }),
      newSection('entries', 'Education', {
        entries: [
          newEntry({
            title: 'University of Somewhere',
            date: 'Start - End',
            subtitle: 'Bachelor of a subject',
            bullets: [],
          }),
        ],
      }),
      newSection('entries', 'Work Experience', {
        entries: [
          newEntry({
            title: 'Acme Corp',
            date: 'Then - Now',
            subtitle: 'Employee of some sort',
            bullets: bullets(
              'Built some things',
              'Improved some things.',
              'Sold some things.',
            ),
          }),
        ],
      }),
      newSection('entries', 'Personal Projects', {
        entries: [
          newEntry({
            title: 'Thing 1',
            bullets: bullets(
              'Point 1',
              'Point 2',
            ),
          }),
          newEntry({
            title: 'Thing 2',
            bullets: bullets(
              'Point 1',
              'Point 2',
            ),
          }),
        ],
      }),
      newSection('skills', 'Skills', {
        groups: [
          newSkillGroup('Languages', ['Some of them']),
          newSkillGroup('Tools', ['Hammer', 'Drill', 'Screwdriver']),
        ],
      }),
      newSection('list', 'References', {
        bulleted: false,
        items: bullets('Available upon request'),
      }),
    ],
    style: { ...defaultStyle },
  };
}
