const entities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (char) => entities[char]);

type Invitation = {
  subject: string;
  heading: string;
  name?: string;
  intro: string;
  details: string[];
  description: string;
  action: string;
  url: string;
  note: string;
  guest?: boolean;
};

// Table layout and inline styles keep the email readable in common mail clients.
export function renderInvitation(input: Invitation) {
  const {
    subject,
    heading,
    name,
    intro,
    details,
    description,
    action,
    url,
    note,
    guest,
  } = input;
  const greeting = name ? `Hi ${name},` : "Hello,";
  const text = [
    subject,
    greeting,
    intro,
    ...details,
    description,
    `${action}: ${url}`,
    note,
    "Make My Marriage · Plan your entire wedding. Together.",
  ]
    .filter(Boolean)
    .join("\n\n");
  const base = process.env.BETTER_AUTH_URL;
  const imageUrl =
    guest && base
      ? new URL("/website-templates/editorial-ivory.webp", base).href
      : "";
  const image = imageUrl
    ? `<tr><td style="padding:0 20px 20px"><img src="${escape(imageUrl)}" alt="Wedding ceremony" width="560" style="display:block;width:100%;max-width:560px;height:auto;border:0;border-radius:10px"></td></tr>`
    : "";
  const headingHtml = `<h1 style="margin:0 0 18px;font-size:26px;line-height:1.25;color:#23201e;${guest ? "text-align:center;color:#805a43;font-style:italic" : ""}">${escape(heading)}</h1>`;
  const introHtml = `<p style="margin:0 0 16px;font-size:16px;line-height:1.5;${guest ? "text-align:center;color:#805a43" : ""}">${escape(intro)}</p>`;
  const html = `<!doctype html><html><body style="margin:0;padding:0;background-color:#f7f5f2;font-family:Arial,sans-serif;color:#23201e">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f7f5f2"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#fffdf9;border:1px solid #e4ddd5;border-radius:14px">
  <tr><td align="center" style="padding:24px 20px;color:#805a43;font-size:22px;font-weight:bold">Make My Marriage</td></tr>
  ${image}
  <tr><td style="padding:0 20px 24px"><div style="border-top:1px solid #e4ddd5;padding-top:22px">
  ${guest ? introHtml + headingHtml : headingHtml}
  ${guest ? "" : `<p style="margin:0 0 14px;font-size:16px;line-height:1.5">${escape(greeting)}</p>`}
  ${guest ? `<p style="text-align:center;font-size:16px;line-height:1.5">${escape(description)}</p>` : introHtml}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="${guest ? "border-top:1px solid #e4ddd5" : "background-color:#f1eae2;border-radius:10px"}"><tr><td style="padding:16px;color:#634631;font-size:16px;line-height:1.6;${guest ? "text-align:center" : ""}">${details.map((d, i) => (i === 0 ? `<strong style="font-size:19px">${escape(d)}</strong>` : escape(d))).join("<br>")}</td></tr></table>
  ${guest ? "" : `<p style="margin:16px 0;font-size:16px;line-height:1.5">${escape(description)}</p>`}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#805a43" style="border-radius:8px"><a href="${escape(url)}" style="display:block;padding:15px 12px;color:#ffffff;text-decoration:none;font-size:16px;font-weight:bold">${escape(action)}</a></td></tr></table>
  <p style="font-size:13px;line-height:1.5;color:#625c57;${guest ? "text-align:center" : ""}">${escape(note)}</p>
  <div style="border-top:1px solid #e4ddd5;padding-top:16px;text-align:center;font-size:13px;line-height:1.5;color:#625c57">Make My Marriage · Plan your entire wedding. Together.</div>
  </div></td></tr></table></td></tr></table></body></html>`;
  return { subject, text, html };
}

export function formatInvitationDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date.slice(0, 10) + "T00:00:00Z"));
}
