/**
 * Cloudflare Workers AI copy agent.
 *
 * Writes the human-sounding paragraphs of the notification emails (welcome,
 * registration, payment confirmation/reminder). Delivery itself is Resend —
 * Cloudflare does not offer transactional email sending.
 *
 * If the token, the account lookup or the model call fails, callers fall back
 * to their built-in copy so a missing AI key can never block an email.
 */

const CF_API_BASE = 'https://api.cloudflare.com/client/v4';
const MODEL = '@cf/meta/llama-3.1-8b-instruct';
const TIMEOUT_MS = 12000;

let cachedAccountId: string | null = null;

const SYSTEM_PROMPT = `You are the email copywriter for Abangani Stokvel Fund, a South African stokvel that helps parents save monthly for their children's school uniforms and stationery.

Voice: warm, encouraging, professional, plain English (South African). Never salesy, never threatening, never over-familiar.
Rules:
- Write 2 to 3 short paragraphs, separated by a blank line. Each paragraph is at most 3 sentences and 45 words.
- Plain text only: no markdown, no bullet characters, no headings, no subject line.
- No greetings, no sign-off, no names like "Dear ..." and no "Warm regards" — those are added separately.
- Never include URLs, domain names, email addresses or phone numbers.
- Use the Rand symbol (R) for money. Keep every fact you are given exactly as given.`;

async function getAccountId(): Promise<string | null> {
  if (process.env.CLOUDFLARE_ACCOUNT_ID) return process.env.CLOUDFLARE_ACCOUNT_ID;
  if (cachedAccountId) return cachedAccountId;

  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!token) return null;

  try {
    const response = await fetch(`${CF_API_BASE}/accounts`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`Cloudflare AI: account lookup failed (${response.status})`);
      return null;
    }
    const data: any = await response.json();
    cachedAccountId = data?.result?.[0]?.id ?? null;
    if (!cachedAccountId) console.error('Cloudflare AI: no account available to the API token');
    return cachedAccountId;
  } catch (error) {
    console.error('Cloudflare AI: account lookup error', error);
    return null;
  }
}

/**
 * Returns the generated paragraphs, or `[]` when the AI is unavailable so the
 * caller can use its built-in copy.
 */
export async function generateEmailCopy(instructions: string): Promise<string[]> {
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!token) return [];

  const accountId = await getAccountId();
  if (!accountId) return [];

  try {
    const response = await fetch(`${CF_API_BASE}/accounts/${accountId}/ai/run/${MODEL}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: instructions },
        ],
        max_tokens: 420,
        temperature: 0.6,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!response.ok) {
      console.error(`Cloudflare AI: generation failed (${response.status}):`, await response.text());
      return [];
    }

    const data: any = await response.json();
    const text: string = data?.result?.response ?? data?.result?.choices?.[0]?.message?.content ?? '';

    return text
      .replace(/\r/g, '')
      .replace(/\*\*/g, '')
      .replace(/^#+\s*/gm, '')
      .split(/\n\s*\n/)
      .map((block) => block.replace(/\s+/g, ' ').trim())
      .filter((block) => block.length > 0)
      .slice(0, 3);
  } catch (error) {
    console.error('Cloudflare AI: generation error', error);
    return [];
  }
}
