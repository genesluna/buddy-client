import MockAdapter from 'axios-mock-adapter';

const originalEnv = process.env;

beforeEach(() => {
  jest.resetModules();
  process.env = { ...originalEnv, NEXT_PUBLIC_API_URL: 'http://localhost:3000' };
});

afterEach(() => {
  process.env = originalEnv;
});

describe('axios-instance', () => {
  describe('configuration', () => {
    it('creates axios instance with correct config', async () => {
      const { default: api } = await import('./axios-instance');

      expect(api.defaults.baseURL).toBe('http://localhost:3000');
      expect(api.defaults.withCredentials).toBe(true);
      expect(api.defaults.timeout).toBe(30000);
      expect(api.defaults.headers['Content-Type']).toBe('application/json');
    });

    it('throws error when NEXT_PUBLIC_API_URL is not set', async () => {
      process.env.NEXT_PUBLIC_API_URL = '';

      await expect(import('./axios-instance')).rejects.toThrow(
        'NEXT_PUBLIC_API_URL environment variable is not configured'
      );
    });

    it('creates separate refreshApi instance', async () => {
      const { default: api, refreshApi } = await import('./axios-instance');

      expect(api).not.toBe(refreshApi);
      expect(refreshApi.defaults.baseURL).toBe('http://localhost:3000');
      expect(refreshApi.defaults.withCredentials).toBe(true);
    });
  });

  describe('response interceptor', () => {
    let api: typeof import('./axios-instance').default;
    let refreshApi: typeof import('./axios-instance').refreshApi;
    let runSessionTransition: typeof import('./axios-instance').runSessionTransition;
    let waitForRefresh: () => Promise<void>;
    let mockApi: MockAdapter;
    let mockRefreshApi: MockAdapter;
    let dispatchEventSpy: jest.SpyInstance;

    beforeEach(async () => {
      jest.resetModules();
      process.env.NEXT_PUBLIC_API_URL = 'http://localhost:3000';

      const axiosModule = await import('./axios-instance');
      api = axiosModule.default;
      refreshApi = axiosModule.refreshApi;
      runSessionTransition = axiosModule.runSessionTransition;
      waitForRefresh = () => runSessionTransition(async () => undefined);

      mockApi = new MockAdapter(api);
      mockRefreshApi = new MockAdapter(refreshApi);

      dispatchEventSpy = jest.spyOn(window, 'dispatchEvent');
    });

    afterEach(() => {
      mockApi.restore();
      mockRefreshApi.restore();
      dispatchEventSpy.mockRestore();
    });

    it('passes through successful responses', async () => {
      mockApi.onGet('/test').reply(200, { data: 'success' });

      const response = await api.get('/test');
      expect(response.data).toEqual({ data: 'success' });
    });

    it('passes through non-401 errors', async () => {
      mockApi.onGet('/test').reply(500, { error: 'Server error' });

      await expect(api.get('/test')).rejects.toMatchObject({
        response: { status: 500 },
      });
    });

    it('attempts token refresh on 401 error', async () => {
      mockApi.onGet('/protected').replyOnce(401);
      mockApi.onGet('/protected').reply(200, { data: 'success' });
      mockRefreshApi.onPost('/auth/refresh').reply(200, {});

      const response = await api.get('/protected');
      expect(response.data).toEqual({ data: 'success' });
      expect(mockRefreshApi.history.post).toHaveLength(1);
    });

    it('does not refresh when the login answers 401', async () => {
      mockApi.onPost('/auth/login').reply(401, { message: 'Bad credentials' });

      await expect(api.post('/auth/login', {})).rejects.toMatchObject({
        response: { status: 401, data: { message: 'Bad credentials' } },
      });
      expect(mockRefreshApi.history.post).toHaveLength(0);
      expect(mockApi.history.post).toHaveLength(1);
    });

    it('does not refresh when /auth/refresh is called through api and answers 401', async () => {
      mockApi.onPost('/auth/refresh').reply(401);

      await expect(api.post('/auth/refresh')).rejects.toMatchObject({
        response: { status: 401 },
      });
      expect(mockRefreshApi.history.post).toHaveLength(0);
    });

    it('refreshes when the logout answers 401', async () => {
      mockApi.onPost('/auth/logout').replyOnce(401);
      mockApi.onPost('/auth/logout').reply(204);
      mockRefreshApi.onPost('/auth/refresh').reply(200, {});

      const response = await api.post('/auth/logout');
      expect(response.status).toBe(204);
      expect(mockRefreshApi.history.post).toHaveLength(1);
    });

    it.each([401, 403])(
      'repeats the original request once when the refresh answers %i and another tab renewed the session',
      async (refreshStatus) => {
        mockApi.onGet('/protected').replyOnce(401);
        mockApi.onGet('/protected').reply(200, { data: 'success' });
        mockRefreshApi.onPost('/auth/refresh').reply(refreshStatus);

        const response = await api.get('/protected');
        expect(response.data).toEqual({ data: 'success' });
        expect(mockApi.history.get).toHaveLength(2);
        expect(mockRefreshApi.history.post).toHaveLength(1);
      }
    );

    it.each([401, 403])(
      'returns the error of the repeated request when the refresh answers %i and the session is gone',
      async (refreshStatus) => {
        mockApi.onGet('/protected').replyOnce(401);
        mockApi.onGet('/protected').replyOnce(401, { from: 'retry' });
        mockRefreshApi.onPost('/auth/refresh').reply(refreshStatus);

        await expect(api.get('/protected')).rejects.toMatchObject({
          response: { status: 401, data: { from: 'retry' } },
        });
        expect(mockApi.history.get).toHaveLength(2);
        expect(mockRefreshApi.history.post).toHaveLength(1);
      }
    );

    it.each([
      ['429', (m: MockAdapter) => m.onPost('/auth/refresh').reply(429), { response: { status: 429 } }],
      ['500', (m: MockAdapter) => m.onPost('/auth/refresh').reply(500), { response: { status: 500 } }],
      ['a network error', (m: MockAdapter) => m.onPost('/auth/refresh').networkError(), { message: 'Network Error' }],
    ])(
      'returns the refresh error without repeating the request when the refresh fails with %s',
      async (_label, setupRefresh, expected) => {
        mockApi.onGet('/protected').reply(401);
        setupRefresh(mockRefreshApi);

        await expect(api.get('/protected')).rejects.toMatchObject(expected);
        expect(mockApi.history.get).toHaveLength(1);
      }
    );

    it('never dispatches an auth:logout event', async () => {
      mockApi.onGet('/protected').reply(401);
      mockRefreshApi.onPost('/auth/refresh').reply(500);

      await expect(api.get('/protected')).rejects.toBeDefined();
      expect(dispatchEventSpy).not.toHaveBeenCalled();
    });

    it('queues requests while refresh is in progress and refreshes once', async () => {
      let refreshResolve: () => void;
      const refreshPromise = new Promise<void>((resolve) => {
        refreshResolve = resolve;
      });

      mockApi.onGet('/protected1').replyOnce(401);
      mockApi.onGet('/protected2').replyOnce(401);
      mockApi.onGet('/protected1').reply(200, { data: 'result1' });
      mockApi.onGet('/protected2').reply(200, { data: 'result2' });

      mockRefreshApi.onPost('/auth/refresh').reply(async () => {
        await refreshPromise;
        return [200, {}];
      });

      const request1 = api.get('/protected1');
      const request2 = api.get('/protected2');

      await new Promise((resolve) => setTimeout(resolve, 50));
      refreshResolve!();

      const [response1, response2] = await Promise.all([request1, request2]);

      expect(response1.data).toEqual({ data: 'result1' });
      expect(response2.data).toEqual({ data: 'result2' });
      expect(mockRefreshApi.history.post).toHaveLength(1);
    });

    it('does not open a second refresh when a queued request gets 401 again', async () => {
      let refreshResolve: () => void;
      const refreshPromise = new Promise<void>((resolve) => {
        refreshResolve = resolve;
      });

      mockApi.onGet('/protected1').replyOnce(401);
      mockApi.onGet('/protected1').reply(200, { data: 'result1' });
      mockApi.onGet('/protected2').reply(401);

      mockRefreshApi.onPost('/auth/refresh').reply(async () => {
        await refreshPromise;
        return [200, {}];
      });

      const request1 = api.get('/protected1');
      const request2 = api.get('/protected2');

      await new Promise((resolve) => setTimeout(resolve, 50));
      refreshResolve!();

      await expect(request1).resolves.toMatchObject({ data: { data: 'result1' } });
      await expect(request2).rejects.toMatchObject({ response: { status: 401 } });
      expect(mockRefreshApi.history.post).toHaveLength(1);
      expect(mockApi.history.get.filter((r) => r.url === '/protected2')).toHaveLength(2);
      expect(
        mockApi.history.get.filter((r) => r.url === '/protected2').at(-1)
      ).toMatchObject({ _retry: true });
    });

    it('does not retry already retried requests', async () => {
      mockApi.onGet('/protected').reply(401);
      mockRefreshApi.onPost('/auth/refresh').reply(200, {});

      await expect(api.get('/protected')).rejects.toMatchObject({
        response: { status: 401 },
      });
      expect(mockRefreshApi.history.post).toHaveLength(1);
    });

    describe('runSessionTransition', () => {
      function holdRefresh(status: number) {
        let release!: () => void;
        const released = new Promise<void>((resolve) => {
          release = resolve;
        });
        mockRefreshApi.onPost('/auth/refresh').reply(async () => {
          await released;
          return [status, {}];
        });
        return release;
      }

      async function trackSettled(promise: Promise<void>) {
        let settled = false;
        promise.then(() => {
          settled = true;
        });
        await new Promise((resolve) => setTimeout(resolve, 50));
        return () => settled;
      }

      it('resolves right away when no refresh is in flight', async () => {
        await expect(waitForRefresh()).resolves.toBeUndefined();
        expect(mockRefreshApi.history.post).toHaveLength(0);
      });

      it('resolves only after the in-flight refresh answers', async () => {
        mockApi.onGet('/protected').replyOnce(401);
        mockApi.onGet('/protected').reply(200, {});
        const release = holdRefresh(200);

        const request = api.get('/protected');
        await new Promise((resolve) => setTimeout(resolve, 50));
        expect(mockRefreshApi.history.post).toHaveLength(1);

        const waiting = waitForRefresh();
        const isSettled = await trackSettled(waiting);
        expect(isSettled()).toBe(false);

        release();
        await expect(waiting).resolves.toBeUndefined();
        await request;
      });

      it('resolves without rejecting when the in-flight refresh fails', async () => {
        mockApi.onGet('/protected').reply(401);
        const release = holdRefresh(500);

        const request = api.get('/protected');
        await new Promise((resolve) => setTimeout(resolve, 50));

        const waiting = waitForRefresh();
        const isSettled = await trackSettled(waiting);
        expect(isSettled()).toBe(false);

        release();
        await expect(waiting).resolves.toBeUndefined();
        await expect(request).rejects.toMatchObject({ response: { status: 500 } });
      });

      it('does not let another request start a refresh while it runs', async () => {
        mockApi.onGet('/auth/me').reply(401);
        mockApi.onPost('/auth/logout').reply(204);
        mockRefreshApi.onPost('/auth/refresh').reply(200);

        await runSessionTransition(async () => {
          await expect(api.get('/auth/me')).rejects.toMatchObject({
            response: { status: 401 },
          });
          await api.post('/auth/logout');
        });

        expect(mockRefreshApi.history.post).toHaveLength(0);
      });

      it('still refreshes and retries the logout itself', async () => {
        mockApi.onPost('/auth/logout').replyOnce(401);
        mockApi.onPost('/auth/logout').reply(204);
        mockRefreshApi.onPost('/auth/refresh').reply(200);

        await runSessionTransition(() => api.post('/auth/logout'));

        expect(mockRefreshApi.history.post).toHaveLength(1);
        expect(mockApi.history.post).toHaveLength(2);
      });

      it('lets requests refresh again once it ends, also after a failure', async () => {
        mockApi.onGet('/protected').replyOnce(401);
        mockApi.onGet('/protected').reply(200, {});
        mockRefreshApi.onPost('/auth/refresh').reply(200);

        await expect(
          runSessionTransition(() => Promise.reject(new Error('boom')))
        ).rejects.toThrow('boom');
        await api.get('/protected');

        expect(mockRefreshApi.history.post).toHaveLength(1);
      });
    });

    it('rejects queued requests with the refresh error when the refresh fails', async () => {
      mockApi.onGet('/protected1').reply(401);
      mockApi.onGet('/protected2').reply(401);
      mockRefreshApi.onPost('/auth/refresh').reply(500);

      const request1 = api.get('/protected1');
      const request2 = api.get('/protected2');

      await expect(request1).rejects.toMatchObject({ response: { status: 500 } });
      await expect(request2).rejects.toMatchObject({ response: { status: 500 } });
      expect(mockRefreshApi.history.post).toHaveLength(1);
    });
  });
});
