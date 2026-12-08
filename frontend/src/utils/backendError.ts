export const BACKEND_UNAVAILABLE_MESSAGE =
  'Unable to connect to the backend server. Please try again later.';

export async function parseJsonSafe(res: Response): Promise<Record<string, unknown> | null> {
  try {
    const data = await res.json();
    return data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function isBackendUnavailableResponse(
  res: Response,
  parsedBody?: Record<string, unknown> | null
): boolean {
  if (res.status === 502 || res.status === 503 || res.status === 504) {
    return true;
  }

  if (res.status >= 500) {
    const hasBackendPayload =
      parsedBody !== null &&
      parsedBody !== undefined &&
      (typeof parsedBody.message === 'string' ||
        typeof parsedBody.error === 'string' ||
        typeof parsedBody.code === 'string');
    return !hasBackendPayload;
  }

  return false;
}
