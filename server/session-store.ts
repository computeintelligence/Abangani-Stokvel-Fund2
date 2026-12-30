import session from "express-session";

/**
 * Session store backed by the Supabase `Session` table (sid, sess, expire).
 *
 * Without it express-session keeps sessions in memory, so every restart logs
 * everyone out. Failures here never block a login: they are logged and the
 * request continues without a persisted session.
 */

const TABLE = "Session";

export class SupabaseSessionStore extends session.Store {
  constructor(
    private readonly url: string,
    private readonly key: string,
  ) {
    super();
  }

  private async rest<T = any>(
    query: string,
    options: { method?: string; body?: unknown; prefer?: string } = {},
  ): Promise<T> {
    const { method = "GET", body, prefer = "return=representation" } = options;
    const response = await fetch(`${this.url.replace(/\/+$/, "")}/rest/v1/${TABLE}${query ? `?${query}` : ""}`, {
      method,
      headers: {
        apikey: this.key,
        Authorization: `Bearer ${this.key}`,
        "Content-Type": "application/json",
        Prefer: prefer,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    const text = await response.text();
    if (!response.ok) {
      throw new Error(`Supabase ${method} ${TABLE} failed (${response.status}): ${text.slice(0, 200)}`);
    }
    return (text ? JSON.parse(text) : undefined) as T;
  }

  private expiryOf(sess: session.SessionData): string {
    const cookie = sess.cookie;
    if (cookie?.expires) return new Date(cookie.expires).toISOString();
    return new Date(Date.now() + (cookie?.maxAge ?? 24 * 60 * 60 * 1000)).toISOString();
  }

  get(sid: string, callback: (err: any, session?: session.SessionData | null) => void): void {
    this.rest<any[]>(`sid=eq.${encodeURIComponent(sid)}&select=sess,expire&limit=1`)
      .then((rows) => {
        const row = rows?.[0];
        if (!row) return callback(null, null);

        const expiresAt = row.expire ? new Date(String(row.expire)).getTime() : 0;
        if (expiresAt && expiresAt < Date.now()) {
          this.destroy(sid, () => {});
          return callback(null, null);
        }
        callback(null, (row.sess ?? null) as session.SessionData | null);
      })
      .catch((error) => {
        console.error("Session read failed:", error.message);
        callback(null, null);
      });
  }

  set(sid: string, sess: session.SessionData, callback: (err?: any) => void): void {
    const expire = this.expiryOf(sess);

    this.rest<any[]>(`sid=eq.${encodeURIComponent(sid)}`, {
      method: "PATCH",
      body: { sess, expire },
    })
      .then((rows) => {
        if (rows && rows.length > 0) return;
        return this.rest("", { method: "POST", body: { sid, sess, expire }, prefer: "return=minimal" });
      })
      .then(() => callback())
      .catch((error) => {
        console.error("Session write failed:", error.message);
        callback();
      });
  }

  touch(sid: string, sess: session.SessionData, callback: (err?: any) => void): void {
    this.rest(`sid=eq.${encodeURIComponent(sid)}`, {
      method: "PATCH",
      body: { expire: this.expiryOf(sess) },
      prefer: "return=minimal",
    })
      .then(() => callback())
      .catch(() => callback());
  }

  destroy(sid: string, callback: (err?: any) => void): void {
    this.rest(`sid=eq.${encodeURIComponent(sid)}`, { method: "DELETE", prefer: "return=minimal" })
      .then(() => callback())
      .catch((error) => {
        console.error("Session delete failed:", error.message);
        callback();
      });
  }
}

/** `undefined` when Supabase is not configured, so express-session keeps its default store. */
export function createSessionStore(): session.Store | undefined {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? new SupabaseSessionStore(url, key) : undefined;
}
