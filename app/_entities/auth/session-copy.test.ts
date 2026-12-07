type SessionCopyModule = typeof import('./session-copy');

const account = {
  accountId: 'acc-1',
  email: 'fulano@example.com',
  isVerified: true,
  profiles: [{ name: 'Fulano', description: null, profileType: 'USER' }],
};

async function loadModule(): Promise<SessionCopyModule> {
  return import('./session-copy');
}

function securityError() {
  return new DOMException('denied', 'SecurityError');
}

beforeEach(() => {
  jest.resetModules();
  jest.restoreAllMocks();
  localStorage.clear();
});

describe('session-copy', () => {
  it('reads none when there is no copy', async () => {
    const { getSessionCopySnapshot } = await loadModule();

    expect(getSessionCopySnapshot()).toEqual({ kind: 'none' });
  });

  it('reads a good copy with description null', async () => {
    localStorage.setItem('buddy_session', JSON.stringify(account));
    const { getSessionCopySnapshot } = await loadModule();

    expect(getSessionCopySnapshot()).toEqual({ kind: 'copy', account });
  });

  it('keeps an unknown profileType', async () => {
    const stored = {
      ...account,
      profiles: [{ name: 'X', description: 'd', profileType: 'MODERATOR' }],
    };
    localStorage.setItem('buddy_session', JSON.stringify(stored));
    const { getSessionCopySnapshot } = await loadModule();

    expect(getSessionCopySnapshot()).toEqual({ kind: 'copy', account: stored });
    expect(localStorage.getItem('buddy_session')).not.toBeNull();
  });

  it('drops profiles entries that are not objects', async () => {
    localStorage.setItem(
      'buddy_session',
      JSON.stringify({ ...account, profiles: [null, 'text', 3, account.profiles[0]] })
    );
    const { getSessionCopySnapshot } = await loadModule();

    expect(getSessionCopySnapshot()).toEqual({ kind: 'copy', account });
  });

  it.each([
    ['broken JSON', '{not json'],
    ['a non object', '"text"'],
    ['a missing accountId', JSON.stringify({ profiles: [] })],
    ['profiles that are not a list', JSON.stringify({ accountId: 'acc-1', profiles: {} })],
  ])('reads none and clears the copy on subscribe for %s', async (_label, raw) => {
    localStorage.setItem('buddy_session', raw);
    const { getSessionCopySnapshot, subscribeSessionCopy } = await loadModule();

    expect(getSessionCopySnapshot()).toEqual({ kind: 'none' });
    subscribeSessionCopy(() => {});
    expect(localStorage.getItem('buddy_session')).toBeNull();
  });

  it('reads none and never throws when getItem throws SecurityError', async () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw securityError();
    });
    const { getSessionCopySnapshot, subscribeSessionCopy } = await loadModule();

    expect(() => subscribeSessionCopy(() => {})).not.toThrow();
    expect(getSessionCopySnapshot()).toEqual({ kind: 'none' });
  });

  it('never throws when setItem throws SecurityError', async () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw securityError();
    });
    const { writeSessionCopy } = await loadModule();

    expect(() => writeSessionCopy(account as never)).not.toThrow();
  });

  it('never throws when removeItem throws SecurityError', async () => {
    localStorage.setItem('buddy_user', '{}');
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw securityError();
    });
    const { clearSessionCopy, subscribeSessionCopy } = await loadModule();

    expect(() => subscribeSessionCopy(() => {})).not.toThrow();
    expect(() => clearSessionCopy()).not.toThrow();
  });

  it('returns the same object for two reads without a change', async () => {
    localStorage.setItem('buddy_session', JSON.stringify(account));
    const { getSessionCopySnapshot } = await loadModule();

    expect(getSessionCopySnapshot()).toBe(getSessionCopySnapshot());
  });

  it('returns the same none constant for two reads without a copy', async () => {
    const { getSessionCopySnapshot } = await loadModule();

    expect(getSessionCopySnapshot()).toBe(getSessionCopySnapshot());
  });

  it('notifies the listener on write and on clear', async () => {
    const { writeSessionCopy, clearSessionCopy, subscribeSessionCopy, getSessionCopySnapshot } =
      await loadModule();
    const listener = jest.fn();
    subscribeSessionCopy(listener);

    writeSessionCopy(account as never);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(getSessionCopySnapshot()).toEqual({ kind: 'copy', account });

    clearSessionCopy();
    expect(listener).toHaveBeenCalledTimes(2);
    expect(getSessionCopySnapshot()).toEqual({ kind: 'none' });
  });

  it('stops notifying after unsubscribe', async () => {
    const { writeSessionCopy, subscribeSessionCopy } = await loadModule();
    const listener = jest.fn();
    const unsubscribe = subscribeSessionCopy(listener);

    unsubscribe();
    writeSessionCopy(account as never);

    expect(listener).not.toHaveBeenCalled();
  });

  it('returns unknown as the server snapshot', async () => {
    const { getSessionCopyServerSnapshot } = await loadModule();

    expect(getSessionCopyServerSnapshot()).toEqual({ kind: 'unknown' });
    expect(getSessionCopyServerSnapshot()).toBe(getSessionCopyServerSnapshot());
  });

  it('removes the legacy buddy_user key once per load', async () => {
    localStorage.setItem('buddy_user', '{"profiles":[]}');
    const removeSpy = jest.spyOn(Storage.prototype, 'removeItem');
    const { subscribeSessionCopy } = await loadModule();

    subscribeSessionCopy(() => {});
    expect(localStorage.getItem('buddy_user')).toBeNull();

    localStorage.setItem('buddy_user', '{"profiles":[]}');
    subscribeSessionCopy(() => {});

    expect(localStorage.getItem('buddy_user')).not.toBeNull();
    expect(removeSpy.mock.calls.filter(([key]) => key === 'buddy_user')).toHaveLength(1);
  });
});
