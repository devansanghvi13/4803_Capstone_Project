import type { ReactNode } from 'react';

// The band every signed-in page opens with: the page's answer in big type with one gold phrase, a line
// on what is behind it, and the two numbers that matter. Wrap the phrase to stress in <em>.
type Figure = { label: string; value: string | number; gold?: boolean };

export default function PageBand({ id, eyebrow, status, headline, detail, chips, figures }: {
  id: string;
  eyebrow: ReactNode;
  status?: 'open' | 'closed'; // a slight green/red pulsing dot beside the eyebrow for open/closed store status
  headline: ReactNode;
  detail?: string;
  chips?: { label: string; text: string; title?: string; icon?: { src: string; alt: string }; pulse?: boolean }[]; // small facts under the headline, such as today's factors
  figures: Figure[];
}) {
  return (
    <section aria-labelledby={id} className="plan-answer">
      <div className="answer-copy">
        <p className="answer-status" data-status={status}><i aria-hidden="true" />{eyebrow}</p>
        <h2 id={id} className="answer-headline">{headline}</h2>
        {detail && <p className="answer-drivers">{detail}</p>}
        {chips && chips.length > 0 && (
          <ul className="answer-chips">
            {chips.map(chip => (
              <li key={chip.label} title={chip.title} data-has-icon={chip.icon ? true : undefined} data-pulse={chip.pulse || undefined}>
                {chip.icon && <img className="answer-chip-icon" src={chip.icon.src} alt={chip.icon.alt} />}
                <span>{chip.label}</span>
                {chip.text}
              </li>
            ))}
          </ul>
        )}
      </div>
      <dl className="answer-figures">
        {figures.map(figure => (
          <div key={figure.label}>
            <dt>{figure.label}</dt>
            <dd data-sign={figure.gold ? 'up' : 'flat'}>{figure.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
