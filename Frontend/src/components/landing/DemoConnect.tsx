import cloverLogo from '../../images/clover.svg';
import toastLogo from '../../images/toast.svg';

export type Sync = { name: string | null; phase: 'idle' | 'connecting' | 'syncing' };

// The landing demo's first scene: connecting a point of sale. It follows the real Connect page, and the three
// steps on the right move as the connection goes through, so you see how little there is to do.
const providers = [
  { name: 'Clover', logo: cloverLogo },
  { name: 'Toast', logo: toastLogo },
];

export default function DemoConnect({ sync, active }: { sync: Sync; active: boolean }) {
  const steps = [
    { title: 'Choose your point of sale', text: 'Pick Clover or Toast and approve access on their side.', state: sync.phase === 'idle' || sync.phase === 'connecting' ? 'now' : 'done' },
    { title: 'We read your sales history', text: 'Only to build the forecast. Your raw data isn’t stored.', state: sync.phase === 'syncing' ? 'now' : 'todo' },
    { title: 'Your plan is ready', text: 'Recommended quantities for every item, with the reasons.', state: 'todo' },
  ];
  return (
    <div className="demo-connect demo-scene" data-active={active} inert={!active}>
      <div className="demo-connect-pick">
        <span className="demo-step-label">Step 1 of 3</span>
        <h3>Connect your point of sale.</h3>
        <p>Choose where you record sales. It takes one tap.</p>
        <div className="demo-pos-list" data-busy={sync.phase !== 'idle'}>
          {providers.map(({ name, logo }) => (
            <div key={name} className="demo-pos" data-tour={`connect-${name}`} data-active={sync.name === name}>
              <span className="demo-pos-logo"><img src={logo} alt="" width="26" height="26" /></span>
              <span>{name}</span>
              <span className="demo-pos-state" aria-live="polite">
                {sync.name === name && sync.phase === 'connecting' ? 'Connecting…' : sync.name === name && sync.phase === 'syncing' ? 'Connected' : 'Connect'}
              </span>
            </div>
          ))}
        </div>
        <div className="demo-progress" data-phase={sync.phase} aria-hidden="true"><i /></div>
        <p className="demo-sync-note" role="status">
          {sync.phase === 'connecting' ? `Asking ${sync.name} for access…` : sync.phase === 'syncing' ? 'Reading your sales history and building your forecast…' : 'We keep only the weekly predictions, never your raw sales.'}
        </p>
      </div>
      <ol className="demo-steps" aria-label="What happens next">
        {steps.map(step => (
          <li key={step.title} data-state={step.state}>
            <h4>{step.title}</h4>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
