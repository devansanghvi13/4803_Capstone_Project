import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import logo from './logo.svg';

// Anything we don't know yet shows as TBD. The note (visible on hover) records
// what still needs an answer, so nothing here reads as a finished claim.
function TBD({ note }: { note: string }) {
  return (
    <mark className="todo" title={`To confirm: ${note}`}>
      TBD
    </mark>
  );
}

export default function Privacy() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <header className="legal-header wrap">
        <Link className="header-brand" to="/">
          <img className="header-logo" src={logo} alt="" width="40" height="40" />
          <span className="wordmark" aria-label="Stocksavvy home">
            Stocksavvy<span>.</span>
          </span>
        </Link>
      </header>

      <main className="legal wrap" id="main">
        <h1>Privacy and your data</h1>
        <p className="legal-updated">
          Last updated: <TBD note="date" />
        </p>

        <p className="legal-draft">
          <strong>Draft for review.</strong> Stocksavvy is in a pilot stage. This
          page describes how we intend to handle your data and will be finalized,
          and reviewed by a lawyer, before we collect customer data. Items marked{' '}
          <TBD note="this explains the TBD marker" /> are still to be confirmed.
        </p>

        <h2>1. The short version</h2>
        <ul>
          <li>
            We use your data to build your forecast and daily preparation plan.
          </li>
          <li>
            Selling your data: <TBD note="state plainly whether we ever sell data" />
          </li>
          <li>
            Export and deletion on request:{' '}
            <TBD note="confirm we support both, and how" />
          </li>
          <li>
            Questions about your data: <TBD note="privacy contact email" />
          </li>
        </ul>

        <h2>2. What we collect</h2>
        <ul>
          <li>
            <strong>Sales history:</strong> what you sold, how many, and when.
            Where it comes from: <TBD note="POS integration, upload, or both" />
          </li>
          <li>
            <strong>Store details:</strong> your location and opening hours. Other
            store-specific details: <TBD note="list anything else collected" />
          </li>
          <li>
            <strong>Local context:</strong> weather, holidays, and nearby events
            for your area, from public sources. This is not information about
            you.
          </li>
          <li>
            <strong>Account details:</strong>{' '}
            <TBD note="name, email, business name, anything else" />
          </li>
          <li>
            <strong>Basic site usage:</strong>{' '}
            <TBD note="analytics tool, or none" />
          </li>
        </ul>

        <h2>3. How we use it</h2>
        <ul>
          <li>To produce your forecast and your daily preparation plan.</li>
          <li>To show the reasons behind each recommendation.</li>
          <li>To keep the service working and secure.</li>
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
        <p>
          How long we keep your data: <TBD note="retention period" />
        </p>
        <p>
          Deletion after a request or account closure:{' '}
          <TBD note="how quickly we delete" />
        </p>

        <h2>7. Your choices</h2>
        <p>
          You can ask to see, correct, export, or delete your data. How to ask,
          and how quickly we respond:{' '}
          <TBD note="contact method and response time" />
        </p>

        <h2>8. Changes to this page</h2>
        <p>
          If we change how we handle your data, we will update this page and the
          date at the top. How we will tell customers:{' '}
          <TBD note="email, in-app notice, etc." />
        </p>
      </main>
    </>
  );
}
