import { Eye, EyeOff } from 'lucide-react';

// eye icon to hide/show something
export function HideToggle({
  hidden,
  onToggle,
  size = 16,
  subtle = true,
  what = 'item',
}: {
  hidden?: boolean;
  onToggle: () => void;
  size?: number;
  subtle?: boolean;
  what?: string;
}) {
  const label = hidden ? `Show this ${what} on the resume` : `Hide this ${what} from the resume`;
  return (
    <button
      type="button"
      className={`icon-btn hide-toggle${subtle ? ' subtle' : ''}${hidden ? ' on' : ''}`}
      onClick={onToggle}
      title={label}
      aria-label={label}
      aria-pressed={!!hidden}
    >
      {hidden ? <EyeOff size={size} /> : <Eye size={size} />}
    </button>
  );
}
