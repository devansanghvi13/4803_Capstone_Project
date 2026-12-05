import { useEffect, useState } from 'react';
import Spinner from '../shared/Spinner';

const loadingMessages = [
  'Getting your workspace ready...',
  'Great things start here...',
  'Prepping your kitchen forecast...',
  'Checking what is happening around your shop...',
  'Less guesswork, fresher service...',
  'Dialing in today’s prep numbers...',
];

/**
 * Full-area loading state for workspace pages, rotating through hospitality-focused messages in gold.
 */
export default function WorkspaceLoading() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % loadingMessages.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, []);

  const message = loadingMessages[index];
  return (
    <>
      <Spinner label={message} />
      <p key={index} className="workspace-loading-text" aria-hidden="true">
        {message}
      </p>
    </>
  );
}
