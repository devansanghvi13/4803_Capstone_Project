import { createClient, type User } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { getEmailSession, postEmailAuth, type EmailAccount } from './emailAuth';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
);

// AuthLayout runs both checks once and shares the result with its pages.
export function useRestoreAuthSession() {
  const { emailAccount: cookieAccount, setEmailAccount, emailReady } = useEmailSession();
  const { user, googleReady } = useGoogleSession();

  // A restored email cookie may belong to someone other than the browser's Supabase user.
  const emailAccount = user ? null : cookieAccount;
  const sessionReady = emailReady && googleReady;
  const emailConfirmed = emailAccount
    ? emailAccount.email_verified === true
    : Boolean(user?.email && user.email_confirmed_at);

  async function signOut() {
    if (cookieAccount) {
      await postEmailAuth('logout');
      setEmailAccount(null);
    }

    if (user) {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
    }
  }

  return { user, emailAccount, setEmailAccount, sessionReady, emailConfirmed, signOut };
}

// Login, email verification, and ConnectPOS read the session from AuthLayout.
export function useAuthSession() {
  return useOutletContext<ReturnType<typeof useRestoreAuthSession>>();
}

function useEmailSession() {
  const [emailAccount, setEmailAccount] = useState<EmailAccount | null>(null);
  const [emailReady, setEmailReady] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function checkBackendSession() {
      try {
        const account = await getEmailSession(controller.signal);
        if (!controller.signal.aborted) setEmailAccount(account);
      } catch {
        // An unavailable backend should still let the Google sign-in flow continue.
      } finally {
        if (!controller.signal.aborted) setEmailReady(true);
      }
    }

    void checkBackendSession();
    return () => controller.abort();
  }, []);

  return { emailAccount, setEmailAccount, emailReady };
}

function useGoogleSession() {
  const [user, setUser] = useState<User | null>(null);
  const [googleReady, setGoogleReady] = useState(false);

  useEffect(() => {
    // Supabase reports the initial session and subsequent sign-ins and sign-outs.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setGoogleReady(true);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  return { user, googleReady };
}
