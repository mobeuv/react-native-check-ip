export interface CheckIp {
  message: string;
  ipv4: string;
  isError: boolean;
  isPublicIp: boolean;
  isLocalIp: boolean;
  origin: 'AWS' | 'IPIFY' | 'LOCAL';
}

const AWS_URL = 'https://checkip.amazonaws.com';
const IPIFY_URL = 'https://api.ipify.org?format=json';
const REQUEST_TIMEOUT_MS = 5000;

// Each octet must be 0-255; this is the "ipv4 mask" the error messages
// below refer to.
const IPV4_REGEX =
  /^(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])(\.(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])){3}$/;

function isValidIpv4(value: unknown): value is string {
  return typeof value === 'string' && IPV4_REGEX.test(value);
}

function success(ipv4: string, origin: 'AWS' | 'IPIFY'): CheckIp {
  return {
    message: 'Successfully.',
    ipv4,
    isError: false,
    isPublicIp: true,
    isLocalIp: false,
    origin,
  };
}

function failure(message: string): CheckIp {
  return {
    message,
    ipv4: '127.0.0.1',
    isError: true,
    isPublicIp: false,
    isLocalIp: true,
    origin: 'LOCAL',
  };
}

async function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

export async function getIp(): Promise<CheckIp> {
  const awsIp = await getAwsIp();

  if (!awsIp.isError) {
    return awsIp;
  }

  const ipifyIp = await getIpifyIp();

  if (!ipifyIp.isError) {
    return ipifyIp;
  }

  // Retry 1 time using AWS
  const fallback = await getAwsIp();

  if (!fallback.isError) {
    return fallback;
  }

  return failure('All apis returned an error or an ip outside the ipv4 mask.');
}

async function getAwsIp(): Promise<CheckIp> {
  const errorMessage =
    'The aws api returned an error or an ip outside the ipv4 mask.';

  try {
    const response = await fetchWithTimeout(AWS_URL);

    if (!response.ok) {
      return failure(errorMessage);
    }

    const ipFormatted = (await response.text()).trim();

    if (isValidIpv4(ipFormatted)) {
      return success(ipFormatted, 'AWS');
    }

    return failure(errorMessage);
  } catch {
    return failure(errorMessage);
  }
}

async function getIpifyIp(): Promise<CheckIp> {
  const errorMessage =
    'The ipify api returned an error or an ip outside the ipv4 mask.';

  try {
    const response = await fetchWithTimeout(IPIFY_URL);

    if (!response.ok) {
      return failure(errorMessage);
    }

    const data: unknown = await response.json();
    const ip =
      data !== null && typeof data === 'object' && 'ip' in data
        ? (data as { ip: unknown }).ip
        : undefined;

    if (isValidIpv4(ip)) {
      return success(ip, 'IPIFY');
    }

    return failure(errorMessage);
  } catch {
    return failure(errorMessage);
  }
}
