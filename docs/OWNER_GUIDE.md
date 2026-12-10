# Owner guide

How to run Prixa Media's website day to day. Sign in at **prixamedia.digital/admin** with the owner account. Nobody else can create an account.

## Every morning

1. Open **Dashboard**. It shows enquiries per day, leads by status, service and source, the latest leads, reminders due and a warning when follow-ups are overdue. Switch the range between 7, 30, 90 and 365 days.
2. Open **Leads → Overdue follow-ups** to see everyone past their follow-up date. Remember the promise on the site: a reply within one business hour (Mon–Sat, 9 AM–6 PM IST).

## Working a lead

Open a lead from **Leads** (search by name, business, phone, email or reference such as `PM-1001`; filter by status, source or service).

- **Status and follow-up date**: change and press *Save changes*. Statuses: New, Contacted, Consultation scheduled, Strategy discussion, Proposal sent, Negotiation, Won, Lost. Each status also has a symbol, so it is never shown by colour alone.
- The phone number and email are links that open your phone or mail app.
- **Log contact**: record each call or message. Logging a contact stops automatic follow-ups for that lead.
- **Notes**: private notes, newest first.
- **Reminders**: set a date and time (IST). With owner reminders switched on, you get an email when one is due.
- **Pause automated follow-ups**: stops follow-up messages to this one lead.
- **Archive lead**: hides a finished lead from the active list (*Restore lead* brings it back). **Delete** is permanent and asks you to type the reference first.
- The lead page also shows status history, the consents the person gave (with the exact wording) and every automatic message sent or skipped, with the reason.

Leads from phone calls or walk-ins: **Leads → Add lead**.

## Pipeline

**Pipeline** shows leads as columns by status. Drag a card to another column, or use the "Move … to" menu on each card (works with a keyboard and on phones).

## Exporting

**Leads → Export CSV** downloads the current filtered list for Excel or Google Sheets.

## Insights (blog)

**Blog** lists drafts and published articles. Five starter drafts are ready for you to review; none is public until you publish it.

1. Open or create an article. Write in Markdown (`## Heading`, `**bold**`, `- list`, `[link](https://…)`); use the *Preview* tab to check.
2. Fill in the excerpt, category, and optionally SEO title and description (a Google preview is shown).
3. Cover image: JPG, PNG or WebP up to 2 MB, and describe it in the alt text box.
4. Press **Publish**. It appears on /insights immediately. *Unpublish* takes it back to draft.

## Settings

**Settings** has the automation switches (confirmation email, WhatsApp confirmation, follow-ups, new-lead alerts, reminder emails). A switch only works once its service is connected; the page says which ones are ready. It also lists integrations and the audit log of admin actions.

## Website text

All public wording (services, FAQ, about, contact details, hours) lives in the `config/` folder of the code. Ask your developer, or Claude, to change it; it is one place per item, so a change shows everywhere.

## Rules the site follows

No testimonials, client logos, statistics or results are shown until you supply real ones. No prices are published; every enquiry gets a free 15-minute consultation and a custom quotation.
