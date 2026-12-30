import { getIp } from '../index';

const AWS_URL = 'https://checkip.amazonaws.com';
const IPIFY_URL = 'https://api.ipify.org?format=json';

type FetchMock = jest.Mock<Promise<Partial<Response>>, [string, RequestInit?]>;

const fetchMock = jest.fn() as unknown as FetchMock;

function textResponse(body: string, ok = true, status = 200) {
  return {
    ok,
    status,
    text: jest.fn().mockResolvedValue(body),
    json: jest.fn().mockRejectedValue(new Error('not json')),
  };
}

function jsonResponse(body: unknown, ok = true, status = 200) {
  return {
    ok,
    status,
    text: jest.fn().mockResolvedValue(JSON.stringify(body)),
    json: jest.fn().mockResolvedValue(body),
  };
}

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

afterEach(() => {
  jest.useRealTimers();
});

describe('getIp', () => {
  it('returns the AWS ip on success, trimming the response', async () => {
    fetchMock.mockResolvedValueOnce(textResponse('203.0.113.10\n'));

    await expect(getIp()).resolves.toEqual({
      message: 'Successfully.',
      ipv4: '203.0.113.10',
      isError: false,
      isPublicIp: true,
      isLocalIp: false,
      origin: 'AWS',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(AWS_URL);
  });

  it('falls back to ipify when AWS fails', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('network error'))
      .mockResolvedValueOnce(jsonResponse({ ip: '198.51.100.23' }));

    await expect(getIp()).resolves.toEqual({
      message: 'Successfully.',
      ipv4: '198.51.100.23',
      isError: false,
      isPublicIp: true,
      isLocalIp: false,
      origin: 'IPIFY',
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1]?.[0]).toBe(IPIFY_URL);
  });

  it('retries AWS once when both AWS and ipify fail first', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('network error'))
      .mockRejectedValueOnce(new Error('network error'))
      .mockResolvedValueOnce(textResponse('192.0.2.55\n'));

    const result = await getIp();

    expect(result.ipv4).toBe('192.0.2.55');
    expect(result.origin).toBe('AWS');
    expect(result.isError).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[2]?.[0]).toBe(AWS_URL);
  });

  it('returns LOCAL 127.0.0.1 when every attempt fails', async () => {
    fetchMock.mockRejectedValue(new Error('network error'));

    await expect(getIp()).resolves.toEqual({
      message: 'All apis returned an error or an ip outside the ipv4 mask.',
      ipv4: '127.0.0.1',
      isError: true,
      isPublicIp: false,
      isLocalIp: true,
      origin: 'LOCAL',
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('rejects responses outside the ipv4 mask', async () => {
    fetchMock
      .mockResolvedValueOnce(textResponse('999.1.1.1\n'))
      .mockResolvedValueOnce(jsonResponse({ ip: 'not-an-ip' }))
      .mockResolvedValueOnce(textResponse('<html>error</html>'));

    const result = await getIp();

    expect(result.isError).toBe(true);
    expect(result.ipv4).toBe('127.0.0.1');
    expect(result.origin).toBe('LOCAL');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('treats non-200 HTTP responses as errors', async () => {
    fetchMock
      .mockResolvedValueOnce(textResponse('203.0.113.10\n', false, 500))
      .mockResolvedValueOnce(jsonResponse({ ip: '198.51.100.23' }, false, 503))
      .mockResolvedValueOnce(textResponse('203.0.113.10\n', false, 500));

    const result = await getIp();

    expect(result.isError).toBe(true);
    expect(result.origin).toBe('LOCAL');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('treats invalid ipify JSON as an error', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('network error'))
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: jest.fn().mockResolvedValue('not json'),
        json: jest.fn().mockRejectedValue(new Error('invalid json')),
      })
      .mockResolvedValueOnce(textResponse('192.0.2.1\n'));

    const result = await getIp();

    expect(result.ipv4).toBe('192.0.2.1');
    expect(result.origin).toBe('AWS');
  });

  it('aborts a request that takes too long and falls back', async () => {
    jest.useFakeTimers();

    fetchMock
      .mockImplementationOnce(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(new Error('aborted'));
            });
          })
      )
      .mockResolvedValueOnce(jsonResponse({ ip: '198.51.100.7' }));

    const promise = getIp();
    await jest.advanceTimersByTimeAsync(5000);

    await expect(promise).resolves.toMatchObject({
      ipv4: '198.51.100.7',
      origin: 'IPIFY',
      isError: false,
    });
  });
});
