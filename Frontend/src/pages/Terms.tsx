import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import SiteFooter from '../components/shared/SiteFooter';
import SiteHeader from '../components/shared/SiteHeader';
import TBD from '../components/legal/TBD';

const supportEmail = 'support@trystocksavvy.com';

export default function Terms() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="theme-dark">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader />

      <main className="legal wrap" id="main">
        <h1>Terms of Service</h1>
        <p className="legal-updated">Last updated: November 25, 2026</p>

        <p className="legal-draft">
          <strong>Draft for review.</strong> Stocksavvy is in a pilot stage. These
          terms describe how we intend the pilot to work and will be finalized,
          and reviewed by a lawyer, before we open it to customers. Items marked{' '}
          <TBD note="this explains the TBD marker" /> are still to be confirmed.
        </p>

        <h2>1. Acceptance of these terms</h2>
        <p>
          These terms are an agreement between you and Stocksavvy (
          <TBD note="legal company name and entity type" />
          ). By creating an account or using the Stocksavvy website or service
          (together, the &ldquo;Service&rdquo;), you agree to these terms. If you
          do not agree, do not use the Service. You must be at least{' '}
          <TBD note="minimum age, usually 18" /> years old to use it.
        </p>

        <h2>2. What Stocksavvy does</h2>
        <p>
          Stocksavvy helps independent food businesses decide how much to
          prepare. We connect to your point of sale, run forecasting models on
          your sales data together with local context such as weather, holidays,
          and nearby events, and give you a recommended preparation plan.
        </p>

        <h2>3. The pilot</h2>
        <ul>
          <li>
            The Service is in a pilot stage. Features may change, and parts of it
            may be unavailable or unfinished.
          </li>
          <li>
            Forecasts may need manual tuning early on, so they may not be
            accurate right away. We will let you know once everything is working.
          </li>
          <li>
            Cost of taking part in the pilot: <TBD note="free, discounted, or paid, and for how long" />
          </li>
          <li>
            What we ask of pilot participants, such as feedback:{' '}
            <TBD note="expectations, if any" />
          </li>
        </ul>

        <h2>4. Your account</h2>
        <p>
          You are responsible for keeping your sign-in details secure and for
          what happens under your account. Tell us right away at{' '}
          <a href={`mailto:${supportEmail}`}>{supportEmail}</a> if you think
          someone else has used it.
        </p>

        <h2>5. Your data</h2>
        <ul>
          <li>Your business data remains yours.</li>
          <li>
            We do not store your raw POS data. We run forecasting models on it
            and store the weekly predictions. The{' '}
            <Link to="/privacy">Privacy page</Link> explains what we collect, how
            we use it, and who can see it.
          </li>
          <li>
            By connecting your point of sale, you confirm you are allowed to
            share that data with us.
          </li>
        </ul>

        <h2>6. Forecasts are guidance</h2>
        <p>
          Our forecasts and recommendations are an informed starting point. You
          make the final decisions about ordering, preparation, and staffing, and
          your knowledge of your shop still matters. We do not guarantee that a
          forecast will be accurate or that it will improve your results.
        </p>

        <h2>7. Acceptable use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>Use the Service for anything unlawful.</li>
          <li>Access another person&rsquo;s account or data without permission.</li>
          <li>
            Interfere with or disrupt the Service or try to get around its
            security.
          </li>
          <li>
            Copy, reverse engineer, or resell the Service or its forecasts.
          </li>
          <li>Enter false or misleading information.</li>
        </ul>

        <h2>8. Third-party services</h2>
        <p>
          The Service works with other companies&rsquo; products, such as your
          point of sale (we are starting with Clover) and Google sign-in. Their
          own terms apply to your use of them, and we are not responsible for
          them.
        </p>

        <h2>9. Fees and payment</h2>
        <p>
          Fees after the pilot: <TBD note="pricing, billing, refunds" />
        </p>

        <h2>10. Warranties and liability</h2>
        <p>
          Disclaimers of warranty and limits on our liability:{' '}
          <TBD note="to be written with a lawyer" />
        </p>

        <h2>11. Ending your use</h2>
        <p>
          You can stop using the Service at any time. We may suspend or end
          access if these terms are broken or if we end the pilot. What happens
          to your data afterwards is covered on the{' '}
          <Link to="/privacy">Privacy page</Link>. Notice we give before ending
          access: <TBD note="notice period" />
        </p>

        <h2>12. Governing law</h2>
        <p>
          Which law applies and where disputes are handled:{' '}
          <TBD note="state or country, and venue" />
        </p>

        <h2>13. Changes to these terms</h2>
        <p>
          If we change these terms, we will update this page and the date at the
          top. How we will tell you about changes:{' '}
          <TBD note="email, in-app notice, etc." />
        </p>

        <h2>14. Contact</h2>
        <p>
          Questions about these terms: <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
