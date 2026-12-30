import {
  BASE_URL,
  BRAND,
  renderEmail,
  htmlToText,
  escapeHtml,
  paragraph,
  bullets,
  button,
  panel,
  codeBlock,
  signoff,
} from './email-layout';
import { generateEmailCopy } from './email-ai';

// Delivery via Resend (https://resend.com) — Cloudflare Workers AI writes the copy.
const RESEND_API_URL = 'https://api.resend.com/emails';
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'noreply@abanganistokvelfund.co.za';
const FROM_NAME = BRAND.name;
const REPLY_TO_EMAIL = 'abanganinsgroup@gmail.com';
const ADMIN_EMAIL = 'abanganinsgroup@gmail.com';

const money = (amount: number) => `R${amount.toLocaleString('en-ZA')}`;

async function sendEmail(to: string, subject: string, html: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error(`RESEND_API_KEY not set, cannot send email to ${to}: ${subject}`);
    return;
  }

  try {
    const response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${FROM_NAME} <${FROM_EMAIL}>`,
        to: [to],
        reply_to: REPLY_TO_EMAIL,
        subject,
        html,
        text: htmlToText(html),
      }),
    });

    if (!response.ok) {
      console.error(`Failed to send email to ${to} (${response.status}):`, await response.text());
      return;
    }

    const data: any = await response.json().catch(() => null);
    console.log(`Email sent to ${to}: ${subject} (Resend id: ${data?.id ?? 'unknown'})`);
  } catch (error) {
    console.error(`Failed to send email to ${to}:`, error);
  }
}

/** AI paragraphs, or the supplied fallback copy when the AI is unavailable. */
async function narrative(instructions: string, fallback: string[]): Promise<string> {
  const copy = await generateEmailCopy(instructions);
  const paragraphs = copy.length > 0 ? copy : fallback;
  return paragraphs.map((text) => paragraph(escapeHtml(text))).join('');
}

export async function sendWelcomeEmail(name: string, email: string) {
  if (!email) return;

  const body =
    `<p style="margin:0 0 18px;font-size:16px;line-height:1.65;">Dear ${escapeHtml(name)},</p>` +
    (await narrative(
      `Write a welcome email for ${name}, who just created an account on Abangani Stokvel Fund. Explain briefly that a stokvel is a trusted South African community savings group, and that members contribute monthly so their children start each school year with new uniforms and a full stationery pack. Mention they can join from R195 per month and that their next step is to choose a plan and add their children's details.`,
      [
        `Welcome to Abangani Stokvel Fund. We are glad to have you with us.`,
        `A stokvel is a trusted South African community savings group. Our members contribute monthly so that every child starts the school year with brand-new uniforms and a complete stationery pack.`,
        `Your next step is to choose a plan and add your children's details. Membership starts from R195 per month.`,
      ],
    )) +
    bullets([
      `Choose the plan that fits your family`,
      `Add your children and their school details`,
      `Contribute monthly and we handle the rest`,
    ]) +
    button('Register as a member', `${BASE_URL}/register`) +
    signoff();

  const html = renderEmail({
    preheader: `Welcome to Abangani Stokvel Fund — start saving for your children's school needs.`,
    title: `Welcome aboard, ${name.split(' ')[0]}`,
    body,
    footnote: 'Abangani Stokvel Fund is a South African stokvel group. Contributions are pooled and used to buy school uniforms and stationery for members\' children.',
  });

  await sendEmail(email, 'Welcome to Abangani Stokvel Fund', html);
}

export async function sendRegistrationEmail(name: string, email: string, trackingNumber: string, planName: string, amount: number) {
  if (!email) return;

  const body =
    `<p style="margin:0 0 18px;font-size:16px;line-height:1.65;">Dear ${escapeHtml(name)},</p>` +
    (await narrative(
      `Write a registration confirmation email for ${name}, who just registered on the ${planName} plan at R${amount} per month at Abangani Stokvel Fund. Congratulate them, tell them their membership is active, and mention that their next step is to make their first monthly payment from their dashboard.`,
      [
        `Congratulations — your Abangani Stokvel Fund membership is now active on the ${planName} plan.`,
        `Your next step is to make your first monthly payment from your dashboard. Once it is verified, your children's benefits for the school year are secured.`,
      ],
    )) +
    panel([
      ['Membership number', escapeHtml(trackingNumber)],
      ['Plan', escapeHtml(planName)],
      ['Monthly contribution', escapeHtml(money(amount))],
      ['Status', 'Active'],
    ]) +
    paragraph('Please keep your membership number safe — you will need it as a payment reference and when contacting our team.') +
    button('Go to your dashboard', `${BASE_URL}/dashboard`) +
    signoff();

  const html = renderEmail({
    preheader: `Your ${planName} membership is active. Membership number ${trackingNumber}.`,
    title: 'Your membership is active',
    body,
    footnote: 'Payments are verified by our team, usually within one business day.',
  });

  await sendEmail(email, `Registration confirmed — ${planName} plan`, html);
}

export async function sendPaymentSuccessEmail(name: string, email: string, amount: number, month: string, year: number) {
  if (!email) return;

  const body =
    `<p style="margin:0 0 18px;font-size:16px;line-height:1.65;">Dear ${escapeHtml(name)},</p>` +
    (await narrative(
      `Write a short payment confirmation email for ${name}, whose payment of R${amount} for ${month} ${year} has just been verified at Abangani Stokvel Fund. Thank them and encourage them to keep contributing consistently.`,
      [
        `Thank you — your payment of ${money(amount)} for ${month} ${year} has been received and verified.`,
        `Consistent contributions are what make the difference. Every payment brings your children closer to starting the school year fully prepared.`,
      ],
    )) +
    panel([
      ['Amount received', escapeHtml(money(amount))],
      ['Period', escapeHtml(`${month} ${year}`)],
      ['Status', 'Verified'],
    ]) +
    button('View your dashboard', `${BASE_URL}/dashboard`) +
    signoff();

  const html = renderEmail({
    preheader: `Payment of ${money(amount)} for ${month} ${year} is confirmed.`,
    title: 'Payment confirmed',
    body,
  });

  await sendEmail(email, `Payment confirmed — ${money(amount)} for ${month} ${year}`, html);
}

export async function sendPaymentReminderEmail(name: string, email: string, amount: number, unpaidMonths: string[]) {
  if (!email) return;

  const monthsList = unpaidMonths.join(', ');
  const body =
    `<p style="margin:0 0 18px;font-size:16px;line-height:1.65;">Dear ${escapeHtml(name)},</p>` +
    (await narrative(
      `Write a gentle, friendly payment reminder for ${name} at Abangani Stokvel Fund. Their outstanding months are ${monthsList} and their monthly contribution is R${amount}. Encourage them to catch up so their children's benefits stay on track. Be supportive, never threatening.`,
      [
        `This is a friendly reminder that your contributions for ${monthsList} are still outstanding.`,
        `Your monthly contribution is ${money(amount)}. Catching up keeps your children's benefits on track for the school year — and if money is tight this month, our team is happy to help you make a plan.`,
      ],
    )) +
    panel([
      ['Outstanding months', escapeHtml(monthsList)],
      ['Monthly contribution', escapeHtml(money(amount))],
    ]) +
    button('Make a payment', `${BASE_URL}/dashboard`) +
    paragraph(`If you have already paid, please ignore this message — verification can take up to one business day.`) +
    signoff();

  const html = renderEmail({
    preheader: `Friendly reminder: ${monthsList} still outstanding.`,
    title: 'A friendly payment reminder',
    body,
    footnote: `Need help? Call ${BRAND.phone} or reply to this email.`,
  });

  await sendEmail(email, `Payment reminder — ${monthsList}`, html);
}

export async function sendSupplierRegistrationEmail(name: string, email: string, businessName: string, trackingNumber: string) {
  if (!email) return;

  const body =
    `<p style="margin:0 0 18px;font-size:16px;line-height:1.65;">Dear ${escapeHtml(name)},</p>` +
    paragraph(`Thank you for registering <strong>${escapeHtml(businessName)}</strong> as a supplier with Abangani Stokvel Fund. Your application has been received and is now with our team.`) +
    panel([
      ['Business', escapeHtml(businessName)],
      ['Supplier number', escapeHtml(trackingNumber)],
      ['Status', 'Pending review'],
    ]) +
    paragraph('We review every supplier application to make sure our families receive quality uniforms and stationery. You will receive an email as soon as a decision has been made.') +
    button('View your supplier dashboard', `${BASE_URL}/supplier/dashboard`) +
    signoff();

  const html = renderEmail({
    preheader: `Supplier application received for ${businessName}.`,
    title: 'Supplier application received',
    body,
    footnote: 'Reviews are usually completed within three business days.',
  });

  await sendEmail(email, `Supplier application received — ${businessName}`, html);
}

export async function sendSupplierApprovalEmail(name: string, email: string, businessName: string, approved: boolean) {
  if (!email) return;

  const body = approved
    ? `<p style="margin:0 0 18px;font-size:16px;line-height:1.65;">Dear ${escapeHtml(name)},</p>` +
      paragraph(`Good news — <strong>${escapeHtml(businessName)}</strong> has been approved as an official supplier partner of Abangani Stokvel Fund.`) +
      panel([
        ['Business', escapeHtml(businessName)],
        ['Status', 'Approved'],
      ]) +
      paragraph('You can now sign in to your supplier dashboard to manage your profile and the goods you supply. Our team will be in touch about upcoming school-year orders.') +
      button('Go to your dashboard', `${BASE_URL}/supplier/dashboard`) +
      signoff()
    : `<p style="margin:0 0 18px;font-size:16px;line-height:1.65;">Dear ${escapeHtml(name)},</p>` +
      paragraph(`Thank you for applying to supply <strong>${escapeHtml(businessName)}</strong> to Abangani Stokvel Fund.`) +
      paragraph('After reviewing your application, we are unable to approve it at this stage. This is not a reflection of your business — our supplier list is limited by the number of families we serve each year.') +
      paragraph('You are welcome to update your profile and apply again, or contact our team for feedback.') +
      button('Contact our team', `${BASE_URL}/contact`) +
      signoff();

  const html = renderEmail({
    preheader: approved ? `Your supplier application has been approved.` : `An update on your supplier application.`,
    title: approved ? 'Supplier application approved' : 'Update on your supplier application',
    body,
  });

  await sendEmail(email, `Supplier application ${approved ? 'approved' : 'update'} — ${businessName}`, html);
}

export async function sendAffiliateRegistrationEmail(name: string, email: string, trackingNumber: string, affiliateCode: string, affiliateLink: string) {
  if (!email) return;

  const body =
    `<p style="margin:0 0 18px;font-size:16px;line-height:1.65;">Dear ${escapeHtml(name)},</p>` +
    paragraph('Thank you for registering as an affiliate with Abangani Stokvel Fund. Your application has been received and your unique referral link is ready.') +
    panel([
      ['Affiliate number', escapeHtml(trackingNumber)],
      ['Affiliate code', escapeHtml(affiliateCode)],
      ['Status', 'Pending review'],
    ]) +
    paragraph('Once approved, share your link and earn <strong>R5 commission</strong> for every referred member who registers and makes their first payment. Withdrawals unlock at 200 paid referrals.') +
    paragraph(`Your link:<br><a href="${escapeHtml(affiliateLink)}" style="color:${BRAND.colors.accent};word-break:break-all;">${escapeHtml(affiliateLink)}</a>`) +
    button('View your affiliate dashboard', `${BASE_URL}/affiliate/dashboard`) +
    signoff();

  const html = renderEmail({
    preheader: 'Your affiliate registration is in — your referral link is ready.',
    title: 'Affiliate registration received',
    body,
  });

  await sendEmail(email, 'Affiliate registration received — your link is ready', html);
}

export async function sendAffiliateApprovalEmail(name: string, email: string, affiliateLink: string, approved: boolean) {
  if (!email) return;

  const body = approved
    ? `<p style="margin:0 0 18px;font-size:16px;line-height:1.65;">Dear ${escapeHtml(name)},</p>` +
      paragraph('Your affiliate application has been <strong>approved</strong>. You can start sharing your link today.') +
      panel([
        ['Commission', 'R5 per referred paid member'],
        ['Withdrawal threshold', '200 paid referrals (R1,000)'],
      ]) +
      paragraph(`Your link:<br><a href="${escapeHtml(affiliateLink)}" style="color:${BRAND.colors.accent};word-break:break-all;">${escapeHtml(affiliateLink)}</a>`) +
      paragraph('A conversion is counted when someone opens your link, signs up, registers on a plan and makes their first payment.') +
      button('Go to your dashboard', `${BASE_URL}/affiliate/dashboard`) +
      signoff()
    : `<p style="margin:0 0 18px;font-size:16px;line-height:1.65;">Dear ${escapeHtml(name)},</p>` +
      paragraph('Thank you for your interest in the Abangani Stokvel Fund affiliate programme.') +
      paragraph('After reviewing your application we are unable to approve it at this stage. If you believe this was a mistake, or you would like more detail, our team is happy to help.') +
      button('Contact our team', `${BASE_URL}/contact`) +
      signoff();

  const html = renderEmail({
    preheader: approved ? 'Your affiliate application is approved — start sharing your link.' : 'An update on your affiliate application.',
    title: approved ? 'Affiliate application approved' : 'Update on your affiliate application',
    body,
  });

  await sendEmail(email, `Affiliate application ${approved ? 'approved' : 'update'}`, html);
}

function invoiceTable(totalConversions: number, commissionEarned: number): string {
  const cell = `padding:12px 14px;font-size:14px;line-height:1.5;color:${BRAND.colors.ink};border-bottom:1px solid #e6ece8;`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;border:1px solid #e6ece8;border-radius:12px;overflow:hidden;">
  <tr style="background:${BRAND.colors.accent};">
    <td style="padding:12px 14px;font-size:11px;line-height:1.4;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:#ffffff;">Description</td>
    <td align="right" style="padding:12px 14px;font-size:11px;line-height:1.4;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:#ffffff;">Qty</td>
    <td align="right" style="padding:12px 14px;font-size:11px;line-height:1.4;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:#ffffff;">Rate</td>
    <td align="right" style="padding:12px 14px;font-size:11px;line-height:1.4;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:#ffffff;">Amount</td>
  </tr>
  <tr>
    <td style="${cell}">Affiliate referral commission</td>
    <td align="right" style="${cell}">${totalConversions}</td>
    <td align="right" style="${cell}">R5.00</td>
    <td align="right" style="${cell}">${escapeHtml(money(commissionEarned))}</td>
  </tr>
  <tr style="background:${BRAND.colors.panel};">
    <td colspan="3" align="right" style="padding:12px 14px;font-size:14px;line-height:1.5;font-weight:600;color:${BRAND.colors.ink};">Total payable</td>
    <td align="right" style="padding:12px 14px;font-size:15px;line-height:1.5;font-weight:700;color:${BRAND.colors.accentDark};">${escapeHtml(money(commissionEarned))}</td>
  </tr>
</table>`;
}

export async function sendWithdrawalInvoiceEmail(
  affiliateName: string,
  affiliateEmail: string,
  affiliatePhone: string,
  trackingNumber: string,
  bankName: string | null,
  accountNumber: string | null,
  totalConversions: number,
  commissionEarned: number,
) {
  const invoiceNumber = `INV-${trackingNumber}-${Date.now().toString(36).toUpperCase()}`;
  const invoiceDate = new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' });

  const adminHtml = renderEmail({
    preheader: `Withdrawal request from ${affiliateName} — ${money(commissionEarned)}.`,
    title: 'Affiliate withdrawal request',
    intro: `Invoice ${invoiceNumber} · ${invoiceDate}`,
    body:
      panel([
        ['Affiliate', `${escapeHtml(affiliateName)}<br>${escapeHtml(affiliateEmail)}<br>${escapeHtml(affiliatePhone)}`],
        ['Affiliate number', escapeHtml(trackingNumber)],
        ['Banking details', `${escapeHtml(bankName || 'Not provided')}<br>${escapeHtml(accountNumber || 'Not provided')}`],
      ]) +
      invoiceTable(totalConversions, commissionEarned) +
      paragraph(`<strong>${escapeHtml(affiliateName)}</strong> has reached ${totalConversions} paid referrals and is requesting a payout of ${escapeHtml(money(commissionEarned))}.`) +
      paragraph('This invoice was generated automatically by the Abangani Stokvel Fund system.'),
    footnote: `Invoice ${invoiceNumber}`,
  });
  await sendEmail(ADMIN_EMAIL, `Withdrawal request — ${affiliateName} (${trackingNumber})`, adminHtml);

  const affiliateHtml = renderEmail({
    preheader: `Your withdrawal request for ${money(commissionEarned)} has been submitted.`,
    title: 'Withdrawal request submitted',
    intro: 'We have received your payout request and our team is processing it.',
    body:
      `<p style="margin:0 0 18px;font-size:16px;line-height:1.65;">Dear ${escapeHtml(affiliateName)},</p>` +
      panel([
        ['Invoice number', escapeHtml(invoiceNumber)],
        ['Date', escapeHtml(invoiceDate)],
        ['Paid referrals', String(totalConversions)],
        ['Amount', escapeHtml(money(commissionEarned))],
      ]) +
      invoiceTable(totalConversions, commissionEarned) +
      paragraph('Funds are transferred to the bank account on your affiliate profile. You will receive an email once the payment has been made.') +
      paragraph(`Questions? Email <a href="mailto:${ADMIN_EMAIL}" style="color:${BRAND.colors.accent};">${ADMIN_EMAIL}</a> or call ${escapeHtml(BRAND.phone)}.`) +
      button('View your dashboard', `${BASE_URL}/affiliate/dashboard`) +
      signoff(),
    footnote: `Invoice ${invoiceNumber}`,
  });
  await sendEmail(affiliateEmail, `Withdrawal request submitted — ${invoiceNumber}`, affiliateHtml);
}

export async function sendPasswordResetEmail(name: string, email: string, resetCode: string) {
  if (!email) return;

  const html = renderEmail({
    preheader: `Your password reset code is ${resetCode}. It expires in 15 minutes.`,
    title: 'Reset your password',
    intro: `Hi ${name.split(' ')[0]}, we received a request to reset the password for your Abangani Stokvel Fund account.`,
    body:
      codeBlock(escapeHtml(resetCode), 'Enter this code on the reset password screen. It expires in 15 minutes.') +
      paragraph('If you did not request a password reset, you can safely ignore this email — your password will stay the same.') +
      paragraph('For your security, never share this code with anyone. Our team will never ask you for it.') +
      signoff(),
    footnote: 'This code can only be used once.',
  });

  await sendEmail(email, 'Your password reset code', html);
}

export async function sendContactFormEmail(fromName: string, fromEmail: string, subject: string, message: string) {
  const html = renderEmail({
    preheader: `New website message from ${fromName}: ${subject}`,
    title: 'New contact message',
    intro: 'A message was submitted through the Abangani Stokvel Fund website.',
    body:
      panel([
        ['From', `${escapeHtml(fromName)}<br>${escapeHtml(fromEmail)}`],
        ['Subject', escapeHtml(subject)],
      ]) +
      paragraph(escapeHtml(message).replace(/\n/g, '<br>')) +
      button('Reply by email', `mailto:${encodeURIComponent(fromEmail)}`),
    footnote: 'Sent from the website contact form.',
  });

  await sendEmail(ADMIN_EMAIL, `Contact form: ${subject} — from ${fromName}`, html);
}
