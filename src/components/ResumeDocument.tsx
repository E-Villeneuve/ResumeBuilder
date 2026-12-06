import { Fragment, forwardRef, useContext, type CSSProperties, type ReactNode } from 'react';
import { findEntry, findSection, newBullet, splitSkills } from '../model';
import type { Bullet, Hideable, Resume, ResumeStyle } from '../types';
import { EditContext, InlineEdit } from './InlineEdit';

export { RichText } from './RichText';

const shown = (item: Hideable) => !item.hidden;

const href = (url: string) => (/^(https?:|mailto:)/i.test(url) ? url : `https://${url}`);

const setText = (list: Bullet[], id: string, text: string) => {
  const b = list.find((x) => x.id === id);
  if (b) b.text = text;
};

/** Replaces a group's visible skills with a typed comma-separated list, keeping ids of skills that stay. */
function setSkills(skills: Bullet[], text: string): Bullet[] {
  const visible = new Map(skills.filter(shown).map((s) => [s.text.toLowerCase(), s]));
  const seen = new Set<string>();
  const next: Bullet[] = [];
  for (const name of splitSkills(text)) {
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const old = visible.get(key);
    next.push(old ? { ...old, text: name } : newBullet(name));
  }
  return [...next, ...skills.filter((s) => s.hidden)];
}

/** Sets the text-size variables on the resume element. `scale` < 1 when fit-to-page shrinks the text. */
export function applySizes(el: HTMLElement, style: ResumeStyle, scale: number) {
  el.style.fontSize = `${style.fontSize * scale}pt`;
  el.style.setProperty('--fs-name', `${style.nameSize * scale}pt`);
  el.style.setProperty('--fs-heading', `${style.headingSize * scale}pt`);
  el.style.setProperty('--fs-sub', `${style.subheadingSize * scale}pt`);
}

interface Props {
  resume: Resume;
  scale: number; // 1, or less when fit-to-page shrinks the text
}

/** The resume itself, as it appears on paper. Editable in place when inside an EditContext. */
export const ResumeDocument = forwardRef<HTMLDivElement, Props>(function ResumeDocument({ resume, scale }, ref) {
  const { personal, sections, style } = resume;
  const editable = !!useContext(EditContext);

  const personalField = (key: 'location' | 'phone' | 'email') => (
    <InlineEdit
      key={key}
      value={personal[key]}
      set={(d, t) => (d.personal[key] = t)}
      ckey={`personal:${key}`}
      reveal={['personal', `personal:${key}`]}
    />
  );

  const contact: ReactNode[] = [];
  if (personal.location) contact.push(personalField('location'));
  if (personal.phone) contact.push(personalField('phone'));
  if (personal.email)
    contact.push(
      <a href={`mailto:${personal.email}`} key="email" onClick={(e) => editable && e.preventDefault()}>
        {personalField('email')}
      </a>,
    );
  personal.links
    .filter((l) => !l.hidden && (l.label || l.url))
    .forEach((l) =>
      contact.push(
        <a
          href={href(l.url)}
          key={l.id}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => editable && e.preventDefault()}
        >
          <InlineEdit
            value={l.label || l.url}
            set={(d, t) => {
              const link = d.personal.links.find((x) => x.id === l.id);
              if (link) link.label = t;
            }}
            ckey={`${l.id}:label`}
            reveal={['personal', l.id]}
          />
        </a>,
      ),
    );

  const vars = {
    fontFamily: style.fontFamily,
    fontSize: `${style.fontSize * scale}pt`,
    '--fs-name': `${style.nameSize * scale}pt`,
    '--fs-heading': `${style.headingSize * scale}pt`,
    '--fs-sub': `${style.subheadingSize * scale}pt`,
    lineHeight: style.lineHeight,
    '--accent': style.accentColor,
    '--section-gap': `${style.sectionSpacing}pt`,
  } as CSSProperties;

  return (
    <div className={`resume${editable ? ' editable' : ''}`} style={vars} ref={ref}>
      <header className="r-header">
        {personal.name && (
          <InlineEdit
            as="h1"
            value={personal.name}
            set={(d, t) => (d.personal.name = t)}
            ckey="personal:name"
            reveal={['personal', 'personal:name']}
          />
        )}
        {contact.length > 0 && (
          <div className="r-contact">
            {contact.map((c, i) => (
              <Fragment key={i}>
                {i > 0 && <span className="sep">|</span>}
                {c}
              </Fragment>
            ))}
          </div>
        )}
      </header>

      {sections.filter(shown).map((s) => {
        const sid = s.id;
        return (
          <section className="r-section" key={sid}>
            <InlineEdit
              as="h2"
              value={s.title}
              set={(d, t) => (findSection(d, sid).title = t)}
              ckey={`${sid}:title`}
              reveal={[sid]}
            />

            {s.kind === 'paragraph' && s.text && (
              <InlineEdit
                as="p"
                className="r-paragraph"
                rich
                multiline
                value={s.text}
                set={(d, t) => (findSection(d, sid).text = t)}
                ckey={`${sid}:text`}
                reveal={[sid]}
              />
            )}

            {s.kind === 'entries' &&
              s.entries.filter(shown).map((e) => {
                const eid = e.id;
                const points = e.bullets.filter((b) => shown(b) && b.text.trim());
                const field = (key: 'title' | 'date' | 'subtitle' | 'location', rich = false) => (
                  <InlineEdit
                    value={e[key]}
                    rich={rich}
                    set={(d, t) => (findEntry(d, sid, eid)[key] = t)}
                    ckey={`${eid}:${key}`}
                    reveal={[sid, eid, `${eid}:${key}`]}
                  />
                );
                return (
                  <div className="r-entry" key={eid}>
                    {(e.title || e.date) && (
                      <div className="r-row r-sub">
                        <strong>{field('title', true)}</strong>
                        <strong className="r-right">{field('date')}</strong>
                      </div>
                    )}
                    {(e.subtitle || e.location) && (
                      <div className="r-row r-sub">
                        <em>{field('subtitle', true)}</em>
                        <em className="r-right">{field('location')}</em>
                      </div>
                    )}
                    {points.length > 0 && (
                      <ul>
                        {points.map((b) => (
                          <InlineEdit
                            key={b.id}
                            as="li"
                            rich
                            value={b.text}
                            set={(d, t) => setText(findEntry(d, sid, eid).bullets, b.id, t)}
                            ckey={`bullet:${b.id}`}
                            reveal={[sid, eid, b.id]}
                          />
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}

            {s.kind === 'skills' && (
              <ul>
                {s.groups.filter(shown).map((g) => {
                  const gid = g.id;
                  const skills = g.skills.filter(shown).map((sk) => sk.text);
                  const label = g.label.trim();
                  if (!label && !skills.length) return null;
                  const group = (d: Resume) => findSection(d, sid).groups.find((x) => x.id === gid)!;
                  return (
                    <li key={gid}>
                      {label && (
                        <strong>
                          <InlineEdit
                            value={g.label}
                            set={(d, t) => (group(d).label = t)}
                            ckey={`${gid}:label`}
                            reveal={[sid, gid]}
                          />
                        </strong>
                      )}
                      {label && skills.length > 0 && ': '}
                      {skills.length > 0 && (
                        <InlineEdit
                          value={skills.join(', ')}
                          commit="blur"
                          set={(d, t) => {
                            const gr = group(d);
                            gr.skills = setSkills(gr.skills, t);
                          }}
                          ckey={`${gid}:skills`}
                          reveal={[sid, gid]}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {s.kind === 'list' && (
              <ul className={s.bulleted ? '' : 'plain'}>
                {s.items
                  .filter((b) => shown(b) && b.text.trim())
                  .map((b) => (
                    <InlineEdit
                      key={b.id}
                      as="li"
                      rich
                      value={b.text}
                      set={(d, t) => setText(findSection(d, sid).items, b.id, t)}
                      ckey={`bullet:${b.id}`}
                      reveal={[sid, b.id]}
                    />
                  ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
});
