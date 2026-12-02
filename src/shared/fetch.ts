/**
 * Trying to parse response body according to headers.
 * @param response Response.
 * @returns Parsing result.
 */
export async function parseResponse(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type')?.toLowerCase() || '';

  if (contentType.includes('application/json') || contentType.includes('+json')) {
    return await response.json();
  }

  if (
    contentType.includes('application/x-www-form-urlencoded') ||
    contentType.includes('multipart/form-data')
  ) {
    return await response.formData();
  }

  if (
    contentType.includes('text/') ||
    contentType.includes('application/xml') ||
    contentType.includes('+xml')
  ) {
    return await response.text();
  }

  return await response.blob();
}
