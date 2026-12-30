/**
 * Shared email design system.
 *
 * Table-based, 600px, Outlook/Gmail/Apple Mail safe. Every email in the app is
 * rendered through `renderEmail`, so branding, spacing and dark-mode behaviour
 * stay identical across notifications.
 */

export const BASE_URL = 'https://abanganistokvelfund.co.za';

export const BRAND = {
  name: 'Abangani Stokvel Fund',
  wordmark: 'ABANGANI',
  wordmarkSub: 'Stokvel Fund',
  tagline: "Investing in your child's future",
  site: BASE_URL,
  phone: '067 608 3942',
  email: 'abanganinsgroup@gmail.com',
  colors: {
    header: '#123c2b',
    accent: '#1f7a55',
    accentDark: '#155c3f',
    ink: '#2c3a33',
    muted: '#6b7d74',
    canvas: '#eef2f0',
    card: '#ffffff',
    panel: '#f2f8f4',
    panelBorder: '#d7e8de',
  },
};

const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

export function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function paragraph(html: string): string {
  return `<p style="margin:0 0 18px;font:400 16px/1.65 ${FONT};color:${BRAND.colors.ink};">${html}</p>`;
}

export function bullets(items: string[]): string {
  const rows = items
    .map(
      (item) =>
        `<tr><td width="18" valign="top" style="padding:0 0 10px;font:400 16px/1.6 ${FONT};color:${BRAND.colors.accent};">&bull;</td><td valign="top" style="padding:0 0 10px;font:400 16px/1.6 ${FONT};color:${BRAND.colors.ink};">${item}</td></tr>`,
    )
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px;">${rows}</table>`;
}

/** Bulletproof call-to-action button. */
export function button(label: string, href: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 26px;"><tr>
  <td align="center" bgcolor="${BRAND.colors.accent}" style="border-radius:10px;mso-padding-alt:14px 30px;">
    <a href="${escapeHtml(href)}" target="_blank" style="display:inline-block;padding:14px 30px;font:600 15px/1 ${FONT};color:#ffffff;text-decoration:none;border-radius:10px;">${escapeHtml(label)}</a>
  </td>
</tr></table>`;
}

/** Tinted card used for key details (tracking number, plan, amounts). */
export function panel(rows: Array<[string, string]>): string {
  const body = rows
    .map(([label, value], index) => {
      const isLast = index === rows.length - 1;
      return `<tr>
      <td style="padding:0 0 5px;font:600 11px/1.4 ${FONT};letter-spacing:1.4px;text-transform:uppercase;color:${BRAND.colors.muted};">${escapeHtml(label)}</td>
    </tr>
    <tr>
      <td style="padding:${isLast ? '0' : '0 0 16px'};font:600 16px/1.5 ${FONT};color:${BRAND.colors.ink};">${value}</td>
    </tr>`;
    })
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="panel" style="margin:0 0 22px;background:${BRAND.colors.panel};border:1px solid ${BRAND.colors.panelBorder};border-radius:12px;">
  <tr><td style="padding:20px 22px;">${body}</td></tr>
</table>`;
}

/** Prominent one-off code (password reset). */
export function codeBlock(code: string, note: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="panel" style="margin:0 0 22px;background:${BRAND.colors.panel};border:1px solid ${BRAND.colors.panelBorder};border-radius:12px;">
  <tr><td align="center" style="padding:24px 22px 8px;font:600 11px/1.4 ${FONT};letter-spacing:1.6px;text-transform:uppercase;color:${BRAND.colors.muted};">Verification code</td></tr>
  <tr><td align="center" style="padding:0 22px 10px;font:700 34px/1.2 ${FONT};letter-spacing:10px;color:${BRAND.colors.accentDark};">${escapeHtml(code)}</td></tr>
  <tr><td align="center" style="padding:0 22px 24px;font:400 13px/1.6 ${FONT};color:${BRAND.colors.muted};">${note}</td></tr>
</table>`;
}

export function divider(): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 22px;"><tr><td style="border-top:1px solid #e6ece8;font-size:0;line-height:0;">&nbsp;</td></tr></table>`;
}

export function signoff(): string {
  return `<p style="margin:0;font:400 16px/1.65 ${FONT};color:${BRAND.colors.ink};">Warm regards,<br><strong style="color:${BRAND.colors.accentDark};">The Abangani Stokvel Fund Team</strong></p>`;
}

/** Headline + optional intro used at the top of every email body. */
function heading(title: string, intro?: string): string {
  return `<h1 class="h1" style="margin:0 0 18px;font:700 24px/1.35 ${FONT};color:${BRAND.colors.accentDark};letter-spacing:-0.2px;">${escapeHtml(title)}</h1>${
    intro ? `<p style="margin:0 0 18px;font:400 17px/1.6 ${FONT};color:${BRAND.colors.ink};">${escapeHtml(intro)}</p>` : ''
  }`;
}

export interface EmailContent {
  /** Hidden preview text shown by the inbox list. */
  preheader: string;
  title: string;
  intro?: string;
  /** Pre-rendered body HTML (paragraphs, panels, buttons…). */
  body: string;
  /** Shown above the copyright line, e.g. a security note. */
  footnote?: string;
}

export function renderEmail(content: EmailContent): string {
  const year = new Date().getFullYear();
  const c = BRAND.colors;
  const preheaderPad = '&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;';

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(content.title)}</title>
<style>
  body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
  table,td{mso-table-lspace:0pt;mso-table-rspace:0pt}
  img{border:0;height:auto;line-height:100%;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic}
  body{margin:0!important;padding:0!important;width:100%!important;background:${c.canvas}}
  a{color:${c.accent}}
  @media only screen and (max-width:620px){
    .container{width:100%!important}
    .px{padding-left:22px!important;padding-right:22px!important}
    .h1{font-size:21px!important}
  }
  @media (prefers-color-scheme:dark){
    body,.bg{background:#0e1512!important}
    .container,.card{background:#16201b!important}
    .text,.text p,.text td,.text strong,.h1{color:#e6eee9!important}
    .muted{color:#9fb3a8!important}
    .panel{background:#1c2922!important;border-color:#2b463a!important}
    .rule{border-color:#2b463a!important}
  }
</style>
</head>
<body class="bg" style="margin:0;padding:0;background:${c.canvas};">
<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${escapeHtml(content.preheader)}${preheaderPad}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="bg" style="background:${c.canvas};">
<tr>
<td align="center" style="padding:30px 12px;">

  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="container" style="width:600px;max-width:600px;background:${c.card};border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(18,60,43,0.10);">

    <tr>
      <td class="px" style="background:${c.header};padding:28px 32px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td style="font:700 18px/1.2 ${FONT};color:#ffffff;letter-spacing:3px;">${escapeHtml(BRAND.wordmark)}</td></tr>
          <tr><td style="padding-top:7px;font:400 11px/1.2 ${FONT};color:#8fd0b3;letter-spacing:2.4px;text-transform:uppercase;">${escapeHtml(BRAND.wordmarkSub)}</td></tr>
        </table>
      </td>
    </tr>
    <tr><td style="height:4px;background:${c.accent};font-size:0;line-height:0;">&nbsp;</td></tr>

    <tr>
      <td class="px text" style="padding:34px 32px 8px;font:400 16px/1.65 ${FONT};color:${c.ink};">
        ${heading(content.title, content.intro)}
        ${content.body}
      </td>
    </tr>

    <tr>
      <td class="px" style="padding:6px 32px 34px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="rule" style="margin:0 0 22px;"><tr><td style="border-top:1px solid #e6ece8;font-size:0;line-height:0;">&nbsp;</td></tr></table>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td style="padding:0 0 6px;font:600 13px/1.5 ${FONT};color:${c.ink};">${escapeHtml(BRAND.name)}</td></tr>
          <tr><td class="muted" style="padding:0 0 4px;font:400 13px/1.6 ${FONT};color:${c.muted};">${escapeHtml(BRAND.tagline)}</td></tr>
          <tr><td class="muted" style="padding:0 0 4px;font:400 13px/1.6 ${FONT};color:${c.muted};">${escapeHtml(BRAND.phone)} &bull; <a href="mailto:${BRAND.email}" style="color:${c.muted};text-decoration:underline;">${escapeHtml(BRAND.email)}</a> &bull; <a href="${BRAND.site}" style="color:${c.muted};text-decoration:underline;">abanganistokvelfund.co.za</a></td></tr>
          ${content.footnote ? `<tr><td class="muted" style="padding:10px 0 0;font:400 12px/1.6 ${FONT};color:${c.muted};">${escapeHtml(content.footnote)}</td></tr>` : ''}
          <tr><td class="muted" style="padding:12px 0 0;font:400 11px/1.6 ${FONT};color:${c.muted};">&copy; ${year} ${escapeHtml(BRAND.name)}. All rights reserved. You are receiving this email because you have an account with us.</td></tr>
        </table>
      </td>
    </tr>

  </table>

  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;">
    <tr><td align="center" class="muted" style="padding:16px 20px 0;font:400 11px/1.6 ${FONT};color:${c.muted};">South Africa &bull; Please do not reply to this automated message.</td></tr>
  </table>

</td>
</tr>
</table>
</body>
</html>`;
}

/** Plain-text alternative (deliverability + accessibility best practice). */
export function htmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<head[\s\S]*?<\/head>/gi, '')
    .replace(/<div style="display:none[\s\S]*?<\/div>/gi, '')
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href, label) => {
      const text = String(label).replace(/<[^>]+>/g, '').trim();
      return text && href.startsWith('http') && !href.includes(text) ? `${text}: ${href}` : text;
    })
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|tr|h1|h2|table)>/gi, '\n\n')
    .replace(/<\/td>/gi, '  ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&zwnj;/g, '')
    .replace(/&bull;/g, '-')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&copy;/g, '(c)')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
