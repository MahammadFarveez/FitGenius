export async function apiFetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  const rawText = await res.text();

  let parsed: unknown = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      if (!res.ok) {
        throw new Error(
          `Server error (HTTP ${res.status}). Please retry in a few seconds.`
        );
      }
      throw new Error(
        'Received a non-JSON response from the server. Please refresh and try again.'
      );
    }
  }

  if (!res.ok) {
    const errMsg =
      parsed && typeof parsed === 'object' && 'error' in parsed && typeof (parsed as { error?: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : `Request failed (HTTP ${res.status}).`;
    throw new Error(errMsg);
  }

  if (parsed === null) {
    throw new Error('Server returned an empty response.');
  }

  return parsed as T;
}
