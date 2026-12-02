import { useEffect } from 'react';
import SiteFooter from '../components/shared/SiteFooter';
import SiteHeader from '../components/shared/SiteHeader';
import TBD from '../components/legal/TBD';

const supportEmail = 'support@trystocksavvy.com';

export default function Privacy() {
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
        <h1>Privacy and your data</h1>
        <p className="legal-updated">Last updated: November 25, 2026</p>

        <p className="legal-draft">
          <strong>Draft for review.</strong> Stocksavvy is in a pilot stage. This
          page describes how we intend to handle your data and will be finalized,
          and reviewed by a lawyer, before we collect customer data. Items marked{' '}
          <TBD note="this explains the TBD marker" /> are still to be confirmed.
        </p>

        <aside className="legal-promise">
          <strong>Your raw sales data is not stored.</strong>
          <p>
            We run math models on your POS data to produce weekly predictions, and
            we store only those predictions. Your raw data is never stored or used
            for anything else.
          </p>
        </aside>

        <h2>1. The short version</h2>
        <ul>
          <li>
            We use your data to build your forecast and daily preparation plan.
          </li>
          <li>
            We do not store your raw POS data. We run forecasting models on it
            and store the weekly predictions.
          </li>
          <li>
            What we do store: your store name, menu items, address, and store
            hours.
          </li>
          <li>
            Selling your data: <TBD note="state plainly whether we ever sell data" />
          </li>
          <li>
            Export and deletion on request:{' '}
            <TBD note="confirm we support both, and how" />
          </li>
          <li>
            Questions about your data: <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
          </li>
        </ul>

        <h2>2. What we collect</h2>
        <ul>
          <li>
            <strong>Sales history:</strong> what you sold, how many, and when,
            read from your point of sale (we&rsquo;re starting with Clover). We
            use it to run the forecast and do not store it.
          </li>
          <li>
            <strong>Store details:</strong> your store name, menu items, address,
            and store hours. We store these.
          </li>
          <li>
            <strong>Local context:</strong> weather, holidays, and nearby events
            for your area, from public sources. This is not information about
            you.
          </li>
          <li>
            <strong>Account details:</strong> your email address and how you sign
            in (email and password, or Google). Anything else:{' '}
            <TBD note="name, business name, phone, anything else" />
          </li>
          <li>
            <strong>Basic site usage:</strong>{' '}
            <TBD note="analytics tool, or none" />
          </li>
        </ul>

        <h2>3. How we use it</h2>
        <ul>
          <li>To produce your forecast and your daily preparation plan.</li>
          <li>
            To run math models on your sales data and store the weekly
            predictions. Your raw data is not used outside of that.
          </li>
          <li>To show the reasons behind each recommendation.</li>
          <li>To keep the service working and secure.</li>
          <li>
            Early in the pilot the model may need manual tuning, so forecasts may
            not be accurate right away. We&rsquo;ll let you know once everything
            is working.
          </li>
          <li>
            Using one business&rsquo;s data to improve forecasts for other
            businesses:{' '}
            <TBD note="yes or no, and how, since owners will ask" />
          </li>
        </ul>

        <h2>4. Who can see it</h2>
        <ul>
          <li>Members of our team who need it to run the service.</li>
          <li>
            Service providers, such as hosting:{' '}
            <TBD note="name providers and the agreements in place" />
          </li>
          <li>
            Anyone else: <TBD note="e.g. only where required by law" />
          </li>
        </ul>

        <h2>5. Where it is stored and how it is protected</h2>
        <p>
          Where it is stored: <TBD note="hosting provider and region" />
        </p>
        <p>
          How it is protected:{' '}
          <TBD note="list only protections actually in place" />
        </p>

        <h2>6. How long we keep it</h2>
        <p>Raw POS data: we do not store it.</p>
        <p>
          Weekly predictions and store details:{' '}
          <TBD note="retention period" />
        </p>
        <p>
          Deletion after a request or account closure:{' '}
          <TBD note="how quickly we delete" />
        </p>

        <h2>7. Your choices</h2>
        <p>
          You can ask to see, correct, export, or delete your data. Email{' '}
          <a href={`mailto:${supportEmail}`}>{supportEmail}</a>. How quickly we
          respond: <TBD note="response time" />
        </p>

        <h2>8. Changes to this page</h2>
        <p>
          If we change how we handle your data, we will update this page and the
          date at the top. How we will tell customers:{' '}
          <TBD note="email, in-app notice, etc." />
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
