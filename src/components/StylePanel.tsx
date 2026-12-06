import { defaultStyle } from '../sampleData';
import type { ResumeStyle, Update } from '../types';

const FONTS: { label: string; value: string }[] = [
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'EB Garamond', value: '"EB Garamond", Garamond, serif' },
  { label: 'Merriweather', value: 'Merriweather, Georgia, serif' },
  { label: 'Calibri', value: 'Calibri, Carlito, "Segoe UI", sans-serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Lato', value: 'Lato, Arial, sans-serif' },
  { label: 'Inter', value: 'Inter, Arial, sans-serif' },
];

function Slider({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="field">
      <span className="slider-label">
        {label}
        <b>
          {value}
          {unit}
        </b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
    </label>
  );
}

export function StylePanel({ style, update }: { style: ResumeStyle; update: Update }) {
  const set = <K extends keyof ResumeStyle>(key: K, value: ResumeStyle[K]) =>
    update((d) => {
      d.style[key] = value;
    }, `style:${key}`);

  return (
    <div className="card open">
      <div className="card-body style-panel">
        <label className="field">
          <span>Font</span>
          <select value={style.fontFamily} onChange={(e) => set('fontFamily', e.target.value)}>
            {FONTS.map((f) => (
              <option key={f.value} value={f.value} style={{ fontFamily: f.value }}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <div className="style-group">
          <div className="style-group-title">Text sizes</div>
          <Slider label="Name" value={style.nameSize} min={14} max={36} step={0.5} unit="pt" onChange={(v) => set('nameSize', v)} />
          <Slider label="Section headers" value={style.headingSize} min={8} max={18} step={0.5} unit="pt" onChange={(v) => set('headingSize', v)} />
          <Slider label="Sub headers (titles, dates)" value={style.subheadingSize} min={8} max={16} step={0.5} unit="pt" onChange={(v) => set('subheadingSize', v)} />
          <Slider label="Point text" value={style.fontSize} min={7} max={14} step={0.5} unit="pt" onChange={(v) => set('fontSize', v)} />
        </div>
        <Slider label="Line height" value={style.lineHeight} min={1} max={1.8} step={0.05} unit="" onChange={(v) => set('lineHeight', v)} />
        <Slider label="Page margins" value={style.margin} min={0.25} max={1.25} step={0.05} unit="in" onChange={(v) => set('margin', v)} />
        <Slider label="Section spacing" value={style.sectionSpacing} min={0} max={20} step={1} unit="pt" onChange={(v) => set('sectionSpacing', v)} />
        <label className="field">
          <span>Heading color</span>
          <input type="color" value={style.accentColor} onChange={(e) => set('accentColor', e.target.value)} />
        </label>
        <label className="field">
          <span>Page size</span>
          <select value={style.pageSize} onChange={(e) => set('pageSize', e.target.value as ResumeStyle['pageSize'])}>
            <option value="letter">US Letter (8.5 × 11 in)</option>
            <option value="a4">A4 (210 × 297 mm)</option>
          </select>
        </label>
        <button
          type="button"
          className="btn-outline"
          onClick={() =>
            update((d) => {
              d.style = { ...defaultStyle, fitToPage: d.style.fitToPage };
            })
          }
        >
          Reset style
        </button>
      </div>
    </div>
  );
}
