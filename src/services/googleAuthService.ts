import { UserRole } from '../types';

export interface RealGoogleProfile {
  email: string;
  fullName: string;
  avatarUrl?: string;
  googleSub: string;
}

const RUNTIME_CLIENT_ID_KEY = 'mediconnect_google_client_id';
const PENDING_OAUTH_ROLE_KEY = 'mediconnect_pending_oauth_role';
const OAUTH_STATE_KEY = 'mediconnect_google_oauth_state';

export function getConfiguredGoogleClientId(): string {
  const envId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  if (envId && !envId.includes('your-google-client-id')) {
    return envId;
  }
  return (localStorage.getItem(RUNTIME_CLIENT_ID_KEY) || '').trim();
}

export function setRuntimeGoogleClientId(clientId: string): void {
  const trimmed = clientId.trim();
  if (trimmed) {
    localStorage.setItem(RUNTIME_CLIENT_ID_KEY, trimmed);
  } else {
    localStorage.removeItem(RUNTIME_CLIENT_ID_KEY);
  }
}

export function isValidGoogleClientId(clientId: string): boolean {
  return clientId.trim().endsWith('.apps.googleusercontent.com') && clientId.trim().length > 30;
}

/**
 * Redirects the browser directly to Google's official OAuth 2.0 account chooser
 * (https://accounts.google.com/o/oauth2/v2/auth).
 */
export function redirectToGoogleAccounts(role: UserRole): void {
  const clientId = getConfiguredGoogleClientId();
  if (!clientId) {
    throw new Error('GOOGLE_CLIENT_ID_MISSING');
  }

  const state = `${role}_${Math.random().toString(36).slice(2)}_${Date.now()}`;
  localStorage.setItem(PENDING_OAUTH_ROLE_KEY, role);
  localStorage.setItem(OAUTH_STATE_KEY, state);

  const redirectUri = window.location.origin;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'token',
    scope: 'openid email profile',
    include_granted_scopes: 'true',
    prompt: 'select_account',
    state
  });

  window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

let pendingCallbackPromise: Promise<{
  profile: RealGoogleProfile;
  role: UserRole;
} | null> | null = null;

/**
 * Checks if the browser just returned from Google's OAuth redirect (#access_token=...)
 * and fetches the real Google user profile from Google's userinfo endpoint.
 * Singleton promise ensures React StrictMode double-mounts safely share the same callback result.
 */
export function consumeGoogleRedirectCallback(): Promise<{
  profile: RealGoogleProfile;
  role: UserRole;
} | null> {
  if (pendingCallbackPromise) {
    return pendingCallbackPromise;
  }

  const hash = window.location.hash;
  if (!hash || (!hash.includes('access_token=') && !hash.includes('error='))) {
    return Promise.resolve(null);
  }

  pendingCallbackPromise = (async () => {
    const params = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
    const error = params.get('error');
    const accessToken = params.get('access_token');
    const returnedState = params.get('state');
    const expectedState = localStorage.getItem(OAUTH_STATE_KEY);
    const pendingRole = (localStorage.getItem(PENDING_OAUTH_ROLE_KEY) as UserRole) || 'patient';

    // Clean up URL hash & temporary OAuth state immediately
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    localStorage.removeItem(OAUTH_STATE_KEY);
    localStorage.removeItem(PENDING_OAUTH_ROLE_KEY);

    if (error) {
      throw new Error(`Google sign-in returned error: ${params.get('error_description') || error}`);
    }

    if (!accessToken) {
      return null;
    }

    if (expectedState && returnedState !== expectedState) {
      throw new Error('Google OAuth state verification failed. Please try signing in again.');
    }

    const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });

    if (!userInfoRes.ok) {
      throw new Error('Failed to verify Google account profile.');
    }

    const profile = await userInfoRes.json();
    if (!profile.email) {
      throw new Error('Google account did not provide an email address.');
    }

    return {
      role: pendingRole,
      profile: {
        email: profile.email,
        fullName: profile.name || profile.given_name || profile.email.split('@')[0],
        avatarUrl: profile.picture,
        googleSub: profile.sub
      }
    };
  })();

  return pendingCallbackPromise;
}
