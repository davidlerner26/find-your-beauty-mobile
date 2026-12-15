import {
  canDelete,
  deleteReducer,
  failureOf,
  initialDeleteState,
  reauthMethod,
} from './delete-account';

describe('reauthMethod', () => {
  it('asks for the password when the account has one, even with Google too', () => {
    expect(reauthMethod(['password'])).toBe('password');
    expect(reauthMethod(['google.com', 'password'])).toBe('password');
  });

  it('asks for Google when it is the only way in', () => {
    expect(reauthMethod(['google.com'])).toBe('google');
  });

  it('has no way to ask for anything else', () => {
    expect(reauthMethod([])).toBeNull();
    expect(reauthMethod(['apple.com'])).toBeNull();
  });
});

describe('failureOf', () => {
  it('knows a wrong password', () => {
    expect(failureOf({ code: 'auth/wrong-password' })).toBe('password');
    expect(failureOf({ code: 'auth/invalid-credential' })).toBe('password');
  });

  it('knows when the server wants a recent login', () => {
    const error = { code: 'functions/unauthenticated', message: 'recent-login-required' };
    expect(failureOf(error)).toBe('recent');
    expect(failureOf({ code: 'functions/unauthenticated', message: 'Sign in first' })).toBe(
      'generic',
    );
  });

  it('knows a payment still open and an admin account', () => {
    expect(
      failureOf({
        code: 'functions/failed-precondition',
        message: 'The account has a booking with a payment still open: cancel it first',
      }),
    ).toBe('payment');
    expect(
      failureOf({
        code: 'functions/failed-precondition',
        message: 'An admin account is not deleted here: take the admin flag away first',
      }),
    ).toBe('admin');
  });

  it('knows too many tries and a missing connection', () => {
    expect(failureOf({ code: 'auth/too-many-requests' })).toBe('limit');
    expect(failureOf({ code: 'functions/resource-exhausted' })).toBe('limit');
    expect(failureOf({ code: 'auth/network-request-failed' })).toBe('network');
  });

  it('copes with anything that is thrown', () => {
    expect(failureOf(null)).toBe('generic');
    expect(failureOf(new Error('boom'))).toBe('generic');
  });
});

describe('deleteReducer', () => {
  it('keeps what is typed and clears the failure', () => {
    const failed = deleteReducer(initialDeleteState, { type: 'fail', failure: 'generic' });
    const next = deleteReducer(failed, { type: 'typed', value: 'ana@example.com' });
    expect(next).toMatchObject({ typed: 'ana@example.com', failure: null });
  });

  it('clears a wrong password so it is typed again, and keeps the e-mail', () => {
    const typed = deleteReducer(initialDeleteState, { type: 'typed', value: 'ana@example.com' });
    const withPassword = deleteReducer(typed, { type: 'password', value: 'wrong' });
    const next = deleteReducer(withPassword, { type: 'fail', failure: 'password' });
    expect(next).toMatchObject({
      status: 'failed',
      failure: 'password',
      password: '',
      typed: 'ana@example.com',
    });
  });

  it('keeps the password for any other failure', () => {
    const withPassword = deleteReducer(initialDeleteState, { type: 'password', value: 'secret' });
    const next = deleteReducer(withPassword, { type: 'fail', failure: 'network' });
    expect(next.password).toBe('secret');
  });

  it('works, fails, and goes back to idle when Google is closed', () => {
    const working = deleteReducer(initialDeleteState, { type: 'start' });
    expect(working.status).toBe('working');
    expect(deleteReducer(working, { type: 'cancel' }).status).toBe('idle');
  });

  it('ends done and forgets what was typed', () => {
    const typed = deleteReducer(initialDeleteState, { type: 'typed', value: 'ana@example.com' });
    expect(deleteReducer(typed, { type: 'done' })).toEqual({
      ...initialDeleteState,
      status: 'done',
    });
  });
});

describe('canDelete', () => {
  const account = { uid: 'u1', email: 'Ana@Example.com' };
  const ready = { ...initialDeleteState, typed: ' ana@example.com ', password: 'secret' };

  it('needs the e-mail typed, without caring about the case or the spaces', () => {
    expect(canDelete(ready, account, 'password')).toBe(true);
    expect(canDelete({ ...ready, typed: 'other@example.com' }, account, 'password')).toBe(false);
  });

  it('needs the password only when that is how the person proves it', () => {
    expect(canDelete({ ...ready, password: '' }, account, 'password')).toBe(false);
    expect(canDelete({ ...ready, password: '' }, account, 'google')).toBe(true);
  });

  it('asks for the id when the account has no e-mail', () => {
    expect(canDelete({ ...ready, typed: 'u1' }, { uid: 'u1', email: '' }, 'google')).toBe(true);
  });

  it('is off while it works, when it is done and when there is no way to prove who it is', () => {
    expect(canDelete({ ...ready, status: 'working' }, account, 'password')).toBe(false);
    expect(canDelete({ ...ready, status: 'done' }, account, 'password')).toBe(false);
    expect(canDelete(ready, account, null)).toBe(false);
  });
});
