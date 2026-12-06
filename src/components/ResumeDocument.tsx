import { Fragment, forwardRef, type CSSProperties, type ReactNode } from 'react';
import type { Hideable, Resume, ResumeStyle } from '../types';

/** Renders **bold** and *italic* markers. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.length > 4 && p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
        if (p.length > 2 && p.startsWith('*') && p.endsWith('*')) return <em key={i}>{p.slice(1, -1)}</em>;
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}

const shown = (item: Hideable) => !item.hidden;

const href = (url: string) => (/^(https?:|mailto:)/i.test(url) ? url : `https://${url}`);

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

/** The resume itself, as it appears on paper. */
export const ResumeDocument = forwardRef<HTMLDivElement, Props>(function ResumeDocument({ resume, scale }, ref) {
  const { personal, sections, style } = resume;

  const contact: ReactNode[] = [];
  if (personal.location) contact.push(personal.location);
  if (personal.phone) contact.push(personal.phone);
  if (personal.email)
    contact.push(
      <a href={`mailto:${personal.email}`} key="email">
        {personal.email}
      </a>,
    );
  personal.links
    .filter((l) => !l.hidden && (l.label || l.url))
    .forEach((l) =>
      contact.push(
        <a href={href(l.url)} key={l.id} target="_blank" rel="noreferrer">
          {l.label || l.url}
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
    <div className="resume" style={vars} ref={ref}>
      <header className="r-header">
        {personal.name && <h1>{personal.name}</h1>}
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

      {sections.filter(shown).map((s) => (
        <section className="r-section" key={s.id}>
          <h2>{s.title}</h2>

          {s.kind === 'paragraph' && s.text && (
            <p className="r-paragraph">
              <RichText text={s.text} />
            </p>
          )}

          {s.kind === 'entries' &&
            s.entries.filter(shown).map((e) => {
              const points = e.bullets.filter((b) => shown(b) && b.text.trim());
              return (
                <div className="r-entry" key={e.id}>
                  {(e.title || e.date) && (
                    <div className="r-row r-sub">
                      <strong>
                        <RichText text={e.title} />
                      </strong>
                      <strong className="r-right">{e.date}</strong>
                    </div>
                  )}
                  {(e.subtitle || e.location) && (
                    <div className="r-row r-sub">
                      <em>
                        <RichText text={e.subtitle} />
                      </em>
                      <em className="r-right">{e.location}</em>
                    </div>
                  )}
                  {points.length > 0 && (
                    <ul>
                      {points.map((b) => (
                        <li key={b.id}>
                          <RichText text={b.text} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}

          {s.kind === 'skills' && (
            <ul>
              {s.groups.filter(shown).map((g) => {
                const skills = g.skills.filter(shown).map((sk) => sk.text);
                const label = g.label.trim();
                if (!label && !skills.length) return null;
                return (
                  <li key={g.id}>
                    {label && <strong>{label}</strong>}
                    {label && skills.length > 0 && ': '}
                    {skills.join(', ')}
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
                  <li key={b.id}>
                    <RichText text={b.text} />
                  </li>
                ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
});
