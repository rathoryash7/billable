/**
 * Parse a fetch Response body once as JSON. Avoids Response.json() throwing
 * when the body is empty or the server returns HTML (e.g. uncaught API errors).
 */
export async function parseApiResponse<T>(
  res: Response,
): Promise<
  { ok: true; data: T } | { ok: false; error: string }
> {
  const text = await res.text();
  const trimmed = text.trim();
  let parsed: unknown;

  if (trimmed.length === 0) {
    if (!res.ok) {
      return {
        ok: false,
        error: `Request failed (${res.status}) with an empty response.`,
      };
    }
    return {
      ok: false,
      error:
        "Empty response from server. If you use a database, ensure PostgreSQL is running and DATABASE_URL is set.",
    };
  }

  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      error:
        "Invalid response from server (not JSON). The API may have crashed—check the terminal and database connection.",
    };
  }

  if (!res.ok) {
    const msg =
      typeof parsed === "object" &&
      parsed !== null &&
      "error" in parsed &&
      typeof (parsed as { error: unknown }).error === "string"
        ? (parsed as { error: string }).error
        : `Request failed (${res.status})`;
    return { ok: false, error: msg };
  }

  return { ok: true, data: parsed as T };
}
