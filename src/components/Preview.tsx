import { Minus, Plus } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import type { Resume } from '../types';
import { applySizes, ResumeDocument } from './ResumeDocument';

const PX_PER_IN = 96;
const PAGE = {
  letter: { w: 8.5 * PX_PER_IN, h: 11 * PX_PER_IN, css: 'letter' },
  a4: { w: (210 / 25.4) * PX_PER_IN, h: (297 / 25.4) * PX_PER_IN, css: 'A4' },
};
const MIN_FIT_FONT = 7;

export function Preview({ resume }: { resume: Resume }) {
  const { style } = resume;
  const page = PAGE[style.pageSize];
  const margin = style.margin * PX_PER_IN;
  const usable = page.h - 2 * margin; // content height that fits on one page

  const docRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);

  // Start zoomed so the page fits the available width
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const fit = (el.clientWidth - 48) / page.w;
    setZoom(Math.min(1, Math.max(0.4, Math.floor(fit * 10) / 10)));
  }, [page.w]);
  const [scale, setScale] = useState(1);
  const [contentHeight, setContentHeight] = useState(0);

  // Measure content; when "fit to one page" is on, binary-search the largest text scale that fits.
  // All text sizes shrink together, so their proportions stay the same.
  useLayoutEffect(() => {
    const el = docRef.current;
    if (!el) return;
    const measure = (sc: number) => {
      applySizes(el, style, sc);
      return el.offsetHeight;
    };

    let sc = 1;
    if (style.fitToPage && measure(1) > usable) {
      let lo = Math.min(1, MIN_FIT_FONT / style.fontSize);
      let hi = 1;
      for (let i = 0; i < 12; i++) {
        const mid = (lo + hi) / 2;
        if (measure(mid) <= usable) lo = mid;
        else hi = mid;
      }
      sc = Math.floor(lo * 100) / 100;
    }
    const h = measure(sc);
    setScale(sc);
    setContentHeight(h);
  }, [resume, style, usable]);

  const pages = Math.max(1, Math.ceil((contentHeight - 0.5) / usable));
  const breaks = Array.from({ length: pages - 1 }, (_, i) => margin + (i + 1) * usable);

  return (
    <div className="preview-scroll" ref={scrollRef}>
      {/* Print setup: zero page margin leaves no room for the browser's date/title/URL/page-number
          headers & footers. Margins are re-created by padding (sides) and the repeating table
          header/footer spacers below (top & bottom of every printed page). */}
      <style>{`@page { size: ${page.css}; margin: 0; }`}</style>

      <div className="page-sizer" style={{ width: page.w * zoom, height: pages * page.h * zoom }}>
        <div
          className="page"
          style={{
            width: page.w,
            minHeight: pages * page.h,
            padding: margin,
            transform: `scale(${zoom})`,
            ['--page-margin' as string]: `${style.margin}in`,
          }}
        >
          <table className="print-frame">
            <thead>
              <tr>
                <td className="print-spacer" />
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <ResumeDocument resume={resume} scale={scale} ref={docRef} />
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td className="print-spacer" />
              </tr>
            </tfoot>
          </table>
          {breaks.map((top, i) => (
            <div className="page-break" style={{ top }} key={i}>
              <span>Page {i + 2}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="zoom-pill">
        <span className={`page-count${pages > 1 ? ' warn' : ''}`} title="Pages">
          {pages} {pages === 1 ? 'page' : 'pages'}
        </span>
        {style.fitToPage && scale < 1 && (
          <span className="fit-info" title="All text sizes reduced to fit one page">
            Text {Math.round(scale * 100)}%
          </span>
        )}
        <button type="button" onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.1).toFixed(1)))} title="Zoom out">
          <Minus size={16} />
        </button>
        <button type="button" className="zoom-value" onClick={() => setZoom(1)} title="Reset zoom">
          {Math.round(zoom * 100)}%
        </button>
        <button type="button" onClick={() => setZoom((z) => Math.min(2, +(z + 0.1).toFixed(1)))} title="Zoom in">
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}
