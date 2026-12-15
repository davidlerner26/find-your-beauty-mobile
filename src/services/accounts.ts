import { httpsCallable } from 'firebase/functions';
import { AccountRow } from '../utils/accounts';
import { functions } from './firebase';

// The accounts of the site, for the admins (Cloud Functions: the clients' data is closed by the Firestore rules).
// Up to 20 accounts that match the e-mail, name or id typed (everything when nothing is typed).
export const searchAccounts = async (query: string) => {
  const { data } = await httpsCallable<{ query: string }, { accounts: AccountRow[] }>(
    functions,
    'searchAccounts',
  )({ query });
  return data.accounts;
};

// Deletes the account with everything it has: Firestore, Storage and Authentication. `confirm` is what the admin
// typed (see confirmationText).
export const deleteAccount = async (uid: string, confirm: string) => {
  const { data } = await httpsCallable<
    { uid: string; confirm: string },
    { ok: boolean; bookings: number; conversations: number }
  >(
    functions,
    'deleteAccount',
  )({ uid, confirm });
  return data;
};

// The person deletes their own account (the stores require it). The account is the one of the login; `confirm` is the
// e-mail they typed. The login has to be recent: the server answers `recent-login-required` otherwise.
export const deleteMyAccount = async (confirm: string) => {
  const { data } = await httpsCallable<
    { confirm: string },
    { ok: boolean; bookings: number; conversations: number }
  >(
    functions,
    'deleteMyAccount',
  )({ confirm });
  return data;
};
