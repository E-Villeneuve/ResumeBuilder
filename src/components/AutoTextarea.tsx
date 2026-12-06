import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> & {
  value: string;
  onChange: (value: string) => void;
  inputRef?: (el: HTMLTextAreaElement | null) => void;
};

/** A textarea that grows with its content. */
export function AutoTextarea({ value, onChange, inputRef, className, ...rest }: Props) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      {...rest}
      rows={1}
      className={`auto-textarea ${className ?? ''}`}
      ref={(el) => {
        ref.current = el;
        inputRef?.(el);
      }}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
