import { brand } from "@/config/brand";

export type LeadForMessage = {
  id: string;
  reference: string;
  full_name: string;
  business_name: string;
  email: string;
  phone_e164: string;
  services: string[];
  challenges: string;
  source: string;
  created_at: string;
};

export type EmailMessage = { subject: string; html: string; text: string };

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function firstName(full: string) {
  return full.trim().split(/\s+/)[0] || "there";
}

function layout(bodyHtml: string, footerHtml = "") {
  return `<!doctype html><html lang="en"><body style="margin:0;background:#2F54D6;font-family:Inter,Arial,sans-serif;color:#0D1A45">
<table role="presentation" width="100%" style="background:#2F54D6" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#2F54D6" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:560px;background:#FFF6E0;border:1px solid #FFF6E0;border-radius:12px" cellpadding="0" cellspacing="0">
<tr><td style="padding:28px 32px 8px;font-family:Manrope,Arial,sans-serif;font-size:20px;font-weight:800;color:#0D1A45">${esc(brand.name)}</td></tr>
<tr><td style="padding:8px 32px 28px;font-size:15px;line-height:1.6;color:#0D1A45">${bodyHtml}</td></tr>
</table>
<p style="max-width:560px;font-size:12px;line-height:1.5;color:#FFF6E0;margin:16px auto 0">${esc(brand.name)} · ${esc(brand.location.city)}, ${esc(brand.location.region)} · ${esc(brand.phone.display)} · ${esc(brand.email.address)}${footerHtml}</p>
</td></tr></table></body></html>`;
}

const contactLinesText = `WhatsApp or call: ${brand.phone.display}\nEmail: ${brand.email.address}\nHours: ${brand.hours.label}`;

export function enquiryConfirmationEmail(lead: LeadForMessage): EmailMessage {
  const name = firstName(lead.full_name);
  const services = lead.services.join(", ");
  const text = `Hi ${name},

Thank you for contacting ${brand.name}. We have received your enquiry (reference ${lead.reference}).

What happens next: we will contact you within one business hour during our working hours (${brand.hours.label}) to arrange your free 15-minute consultation.

You asked about: ${services}

${contactLinesText}

${brand.name}
${brand.tagline}`;
  const html = layout(`<p>Hi ${esc(name)},</p>
<p>Thank you for contacting ${esc(brand.name)}. We have received your enquiry (reference <strong>${esc(lead.reference)}</strong>).</p>
<p><strong>What happens next:</strong> we will contact you within one business hour during our working hours (${esc(brand.hours.label)}) to arrange your free 15-minute consultation.</p>
<p>You asked about: ${esc(services)}</p>
<p>WhatsApp or call: <a href="tel:${brand.phone.e164}" style="color:#2347C0">${esc(brand.phone.display)}</a><br>Email: <a href="mailto:${brand.email.address}" style="color:#2347C0">${esc(brand.email.address)}</a></p>
<p>${esc(brand.name)}<br>${esc(brand.tagline)}</p>`);
  return { subject: `We received your enquiry (${lead.reference})`, html, text };
}

export function followUpEmail(lead: LeadForMessage, n: 1 | 2, unsubscribeUrl: string): EmailMessage {
  const name = firstName(lead.full_name);
  const intro =
    n === 1
      ? `We wanted to check in about your enquiry (${lead.reference}). If you would still like your free 15-minute consultation, reply to this email or WhatsApp us and we will find a time that suits you.`
      : `This is our last reminder about your enquiry (${lead.reference}). Whenever you are ready to talk about your business goals, we are a message away.`;
  const text = `Hi ${name},

${intro}

${contactLinesText}

You are receiving this because you agreed to updates from ${brand.name}. Unsubscribe: ${unsubscribeUrl}`;
  const html = layout(
    `<p>Hi ${esc(name)},</p><p>${esc(intro)}</p>
<p>WhatsApp or call: <a href="tel:${brand.phone.e164}" style="color:#2347C0">${esc(brand.phone.display)}</a><br>Email: <a href="mailto:${brand.email.address}" style="color:#2347C0">${esc(brand.email.address)}</a></p>`,
    `<br>You are receiving this because you agreed to updates from ${esc(brand.name)}. <a href="${esc(unsubscribeUrl)}" style="color:#FFF6E0">Unsubscribe</a>`,
  );
  return { subject: n === 1 ? "Still interested in your free consultation?" : "One last note about your enquiry", html, text };
}

export function ownerNewLeadEmail(lead: LeadForMessage, adminUrl: string): EmailMessage {
  const rows: [string, string][] = [
    ["Reference", lead.reference],
    ["Name", lead.full_name],
    ["Business", lead.business_name || "Not given"],
    ["Phone", lead.phone_e164],
    ["Email", lead.email],
    ["Services", lead.services.join(", ")],
    ["Source", lead.source],
    ["Challenges", lead.challenges],
  ];
  const text = `New enquiry ${lead.reference}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nOpen in CRM: ${adminUrl}`;
  const html = layout(
    `<p><strong>New enquiry ${esc(lead.reference)}</strong></p><table role="presentation" cellpadding="6" style="font-size:14px">${rows
      .map(([k, v]) => `<tr><td style="color:#38456E;vertical-align:top">${esc(k)}</td><td>${esc(v).replace(/\n/g, "<br>")}</td></tr>`)
      .join("")}</table><p><a href="${esc(adminUrl)}" style="color:#2347C0">Open in CRM</a></p>`,
  );
  return { subject: `New enquiry ${lead.reference}: ${lead.full_name}`, html, text };
}

export function ownerReminderEmail(items: { reference: string; full_name: string; due: string; url: string }[]): EmailMessage {
  const text = `Follow-ups due today:\n\n${items.map((i) => `${i.reference} ${i.full_name} (due ${i.due}) ${i.url}`).join("\n")}`;
  const html = layout(
    `<p><strong>Follow-ups due</strong></p><ul>${items
      .map((i) => `<li><a href="${esc(i.url)}" style="color:#2347C0">${esc(i.reference)} ${esc(i.full_name)}</a>, due ${esc(i.due)}</li>`)
      .join("")}</ul>`,
  );
  return { subject: `${items.length} follow-up${items.length === 1 ? "" : "s"} due`, html, text };
}
