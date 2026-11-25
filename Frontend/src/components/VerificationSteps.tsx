export default function VerificationSteps({ current, total }: { current: number; total: number }) {
  const label = `Step ${current} of ${total}`;
  const steps = Array.from({ length: total }, (_, index) => index + 1);
  return (
    <div className="phone-steps" role="img" aria-label={label}>
      {steps.map(step => {
        const status = step < current ? 'done' : step === current ? 'now' : '';
        return <i key={step} className={status} />;
      })}
      <span aria-hidden="true">{label}</span>
    </div>
  );
}
