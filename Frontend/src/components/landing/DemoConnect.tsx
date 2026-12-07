import cloverLogo from '../../images/clover.svg';
import toastLogo from '../../images/toast.svg';
import Arrow from '../shared/Arrow';

export type Sync = { name: string | null; phase: 'idle' | 'connecting' | 'syncing' };

// The landing demo's first scene: connecting a point of sale. Mirrors ConnectPOS and AuthLayout's "What happens next" panel.
const providers = [
  { name: 'Clover', logo: cloverLogo },
  { name: 'Toast', logo: toastLogo },
];

export default function DemoConnect({ sync, active }: { sync: Sync; active: boolean }) {
  const steps = [
    { title: 'Connect your point of sale', text: 'Choose where you record sales, using the options on the left.', state: sync.phase === 'idle' || sync.phase === 'connecting' ? 'now' : 'done' },
    { title: 'We build your forecast', text: 'Our models read your sales and keep only the weekly predictions. Your raw data isn’t stored.', state: sync.phase === 'syncing' ? 'now' : 'todo' },
  ];
  return (
    <div className="demo-connect demo-scene" data-active={active} inert={!active}>
      <div className="demo-connect-pick">
        <span className="demo-step-label">Step 1 of 2</span>
        <h3>Connect your point of sale.</h3>
        <p>Choose where you record sales to build a prep forecast for your shop.</p>
        <div className="demo-pos-list" data-busy={sync.phase !== 'idle'}>
          {providers.map(({ name, logo }) => (
            <button type="button" key={name} className="demo-pos" data-tour={`connect-${name}`} data-active={sync.name === name}>
              <span className="demo-pos-provider">
                <span className="demo-pos-logo"><img src={logo} alt="" width="24" height="24" /></span>
                <span>{name}</span>
              </span>
              {sync.name === name && sync.phase === 'connecting' ? (
                <span className="demo-pos-state" aria-live="polite">Connecting…</span>
              ) : sync.name === name && sync.phase === 'syncing' ? (
                <span className="demo-pos-state" aria-live="polite">Connected</span>
              ) : (
                <Arrow className="demo-pos-arrow" />
              )}
            </button>
          ))}
        </div>
        <div className="demo-progress" data-phase={sync.phase} aria-hidden="true"><i /></div>
        <p className="demo-sync-note" role="status">
          {sync.phase === 'connecting'
            ? `Asking ${sync.name} for access…`
            : sync.phase === 'syncing'
              ? 'Reading your sales history and building your forecast…'
              : ''}
        </p>
        <p className="demo-connect-privacy">
          We use your sales to build your forecast. We don’t store your raw POS data.
        </p>
      </div>
      <section className="demo-next" aria-label="What happens next">
        <h4 className="demo-steps-title">What happens next</h4>
        <ol className="demo-steps">
          {steps.map(step => (
            <li key={step.title} data-state={step.state}>
              <h4>{step.title}</h4>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
        <p className="demo-pilot-note">
          Manual tuning is only added if needed for the pilot.
        </p>
      </section>
    </div>
  );
}
