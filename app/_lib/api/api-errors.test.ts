import { AxiosError, AxiosHeaders } from 'axios';
import { hasApiFieldError } from './api-errors';

function axiosErrorWith(data: unknown, withResponse = true): AxiosError {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError(
    'Request failed',
    'ERR_BAD_REQUEST',
    config,
    undefined,
    withResponse
      ? { status: 400, statusText: 'Bad Request', headers: {}, config, data }
      : undefined
  );
}

describe('hasApiFieldError', () => {
  it('is true when an error item names the field', () => {
    const error = axiosErrorWith({ errors: [{ field: 'other' }, { field: 'name' }] });

    expect(hasApiFieldError(error, 'name')).toBe(true);
  });

  it.each([
    ['another field', axiosErrorWith({ errors: [{ field: 'email' }] })],
    ['no errors list', axiosErrorWith({ message: 'x' })],
    ['a null item', axiosErrorWith({ errors: [null] })],
    ['no body', axiosErrorWith(undefined)],
    ['no response', axiosErrorWith(undefined, false)],
    ['an error that is not from axios', new Error('x')],
  ])('is false for %s', (_label, error) => {
    expect(hasApiFieldError(error, 'name')).toBe(false);
  });
});
