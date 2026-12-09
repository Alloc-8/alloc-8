import { Resend } from "resend";

/**
 * Receives the "Book a demo" form and emails it to the team.
 * Accepts JSON (the page's own script) and a plain form post (no JavaScript).
 */

type Env = { RESEND_API_KEY?: string };

const TO = ["info@cyber-panda.co.uk"];
const FROM = "Alloc-8 <no-reply@alloc-8.co.uk>";

const LIMITS = {
  name: 120,
  email: 200,
  organisation: 200,
  currentSystem: 300,
  message: 4000,
};

function clean(value: unknown, max: number) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim()
    .slice(0, max);
}

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const type = request.headers.get("content-type") ?? "";
  const isJson = type.includes("application/json");

  const finish = (ok: boolean, status: number, error?: string) => {
    if (isJson) return json(ok ? { ok } : { ok, error }, status);
    const back = new URL(ok ? "/?sent=1#demo-sent" : "/?sent=0#demo-status", request.url);
    return Response.redirect(back.toString(), 303);
  };

  let data: Record<string, unknown>;
  try {
    data = isJson
      ? await request.json()
      : Object.fromEntries(await request.formData());
  } catch {
    return finish(false, 400, "The form could not be read.");
  }

  // Bots fill every field, including the hidden one. Say "sent" and drop it.
  if (clean(data.website, 100)) return finish(true, 200);

  const name = clean(data.name, LIMITS.name);
  const email = clean(data.email ?? data.emailAddress, LIMITS.email);
  const organisation = clean(data.organisation, LIMITS.organisation);
  const currentSystem = clean(
    data.currentSystem ?? data.currentPlacementSystem,
    LIMITS.currentSystem
  );
  const message = clean(data.message ?? data.mainChallenges, LIMITS.message);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return finish(false, 400, "Enter a valid email address.");
  }
  if (!name || !organisation) {
    return finish(false, 400, "Enter your name and your university or organisation.");
  }

  if (!env.RESEND_API_KEY) {
    console.error("join: RESEND_API_KEY is not set");
    return finish(false, 500, "The form is not set up yet.");
  }

  const row = (label: string, value: string) =>
    `<p><strong>${label}</strong><br/>${esc(value || "Not given").replace(/\n/g, "<br/>")}</p>`;

  try {
    const resend = new Resend(env.RESEND_API_KEY);
    const result = await resend.emails.send({
      from: FROM,
      to: TO,
      replyTo: email,
      subject: `Demo request${organisation ? `: ${organisation}` : ""}`,
      html: `
        <h2>New demo request from alloc-8.co.uk</h2>
        ${row("Name", name)}
        ${row("Email", email)}
        ${row("University or organisation", organisation)}
        ${row("What they use for placements today", currentSystem)}
        ${row("What they would like us to cover", message)}
      `,
    });

    if (result.error) {
      console.error("join: Resend rejected the email", result.error);
      return finish(false, 502, "The message could not be sent.");
    }
    return finish(true, 200);
  } catch (error) {
    console.error("join: sending failed", error);
    return finish(false, 502, "The message could not be sent.");
  }
};
