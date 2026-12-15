import { confirmationMatches } from './accounts';
import { errorCode } from './error-code';

// Deleting your own account (the stores require it). The rules live here, the screen only shows them.

// How the person proves it is them before the deletion: the password, or the Google account for those who signed in
// with Google. An account with both is asked for the password.
export type ReauthMethod = 'password' | 'google';

export const reauthMethod = (providerIds: string[]): ReauthMethod | null => {
  if (providerIds.includes('password')) return 'password';
  if (providerIds.includes('google.com')) return 'google';
  return null;
};

// What went wrong, in the words of the screen
export type DeleteFailure =
  'password' | 'recent' | 'payment' | 'admin' | 'limit' | 'network' | 'generic';

export const failureOf = (error: unknown): DeleteFailure => {
  const code = errorCode(error);
  const message = (error as { message?: string } | null | undefined)?.message ?? '';
  if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') return 'password';
  if (code === 'auth/too-many-requests' || code === 'functions/resource-exhausted') return 'limit';
  if (code === 'auth/network-request-failed' || code === 'functions/unavailable') return 'network';
  // The server asks for a recent login when the session is old (see deleteMyAccount of the site)
  if (code === 'functions/unauthenticated' && message.includes('recent-login-required')) {
    return 'recent';
  }
  if (code === 'functions/failed-precondition') {
    if (message.includes('payment still open')) return 'payment';
    if (message.includes('admin account')) return 'admin';
  }
  return 'generic';
};

export type DeleteState = {
  // What the person typed to confirm (their e-mail)
  typed: string;
  password: string;
  status: 'idle' | 'working' | 'failed' | 'done';
  failure: DeleteFailure | null;
};

export const initialDeleteState: DeleteState = {
  typed: '',
  password: '',
  status: 'idle',
  failure: null,
};

export type DeleteAction =
  | { type: 'typed'; value: string }
  | { type: 'password'; value: string }
  | { type: 'start' }
  | { type: 'fail'; failure: DeleteFailure }
  // The person closed the Google window: nothing happened
  | { type: 'cancel' }
  | { type: 'done' };

export const deleteReducer = (state: DeleteState, action: DeleteAction): DeleteState => {
  switch (action.type) {
    case 'typed':
      return { ...state, typed: action.value, failure: null };
    case 'password':
      return { ...state, password: action.value, failure: null };
    case 'start':
      return { ...state, status: 'working', failure: null };
    case 'fail':
      // A wrong password is typed again
      return {
        ...state,
        status: 'failed',
        failure: action.failure,
        password: action.failure === 'password' ? '' : state.password,
      };
    case 'cancel':
      return { ...state, status: 'idle' };
    case 'done':
      return { ...initialDeleteState, status: 'done' };
  }
};

// The button works when the e-mail is typed (the id, for an account without e-mail) and, for the password, when there
// is one
export const canDelete = (
  state: DeleteState,
  account: { uid: string; email: string },
  method: ReauthMethod | null,
) =>
  state.status !== 'working' &&
  state.status !== 'done' &&
  method !== null &&
  confirmationMatches(account, state.typed) &&
  (method !== 'password' || state.password.length > 0);
