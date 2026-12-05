import { useId, type ReactNode } from 'react';

// A titled section of the day panel that folds away. The count sits in the heading so a closed
// section still says how much is inside it.
export default function Disclosure({ title, count, open, onToggle, children }: {
  title: string;
  count: number;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section className="disclosure" data-open={open}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle}>
          <span className="disclosure-title">{title}</span>
          <span className="disclosure-count">{count}</span>
          <svg className="chevron" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" /></svg>
        </button>
      </h3>
      <div id={id} hidden={!open}>{children}</div>
    </section>
  );
}
