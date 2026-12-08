import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { clearStoreProfile } from '../settings/storeProfile';
import { getEmailSession, postEmailAuth, type EmailAccount } from './emailAuth';
import { isProtectedPath, redirectToExpiredLogin } from './sessionGuard';

// Email and Google sign-ins both restore the session from FastAPI.
export function useRestoreAuthSession() {
  const [emailAccount, setEmailAccount] = useState<EmailAccount | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const emailConfirmed = emailAccount?.email_verified === true;
  const posConnected = emailAccount?.connected_pos === true;

  useEffect(() => {
    const controller = new AbortController();

    async function checkBackendSession() {
      try {
        const account = await getEmailSession(controller.signal);
        if (!controller.signal.aborted) setEmailAccount(account);
      } catch {
        // Let the sign-in form render if the session check fails.
      } finally {
        if (!controller.signal.aborted) setSessionReady(true);
      }
    }

    void checkBackendSession();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!emailAccount) return;
    let active = true;

    async function handleVisibilityChange() {
      if (document.visibilityState !== 'visible') return;
      try {
        const account = await getEmailSession();
        if (!active || account) return;
        setEmailAccount(null);
        clearStoreProfile();
        if (isProtectedPath(window.location.pathname)) redirectToExpiredLogin();
      } catch {
        // Ignore transient network errors when waking a background tab.
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [emailAccount]);

  async function signOut() {
    if (emailAccount) {
      await postEmailAuth('logout');
      setEmailAccount(null);
    }
    clearStoreProfile();
  }

  return { emailAccount, setEmailAccount, sessionReady, emailConfirmed, posConnected, signOut };
}

// Login, email verification, and ConnectPOS read the session from AuthLayout.
export function useAuthSession() {
  return useOutletContext<ReturnType<typeof useRestoreAuthSession>>();
}
