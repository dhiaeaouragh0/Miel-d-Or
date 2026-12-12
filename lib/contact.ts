"use server";

import { Resend } from "resend";

const clean = (v: FormDataEntryValue | null, max: number) => String(v ?? "").trim().slice(0, max);

/** Sends the contact form to CONTACT_EMAIL through Resend (RESEND_API_KEY in .env). */
export async function sendContact(formData: FormData): Promise<{ success: boolean }> {
  const name = clean(formData.get("name"), 100);
  const email = clean(formData.get("email"), 200);
  const message = clean(formData.get("message"), 5000);

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 2) return { success: false };
  if (!process.env.RESEND_API_KEY || !process.env.CONTACT_EMAIL) {
    console.error("contact form: RESEND_API_KEY or CONTACT_EMAIL missing");
    return { success: false };
  }

  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: "Miel d'Or <onboarding@resend.dev>",
      to: process.env.CONTACT_EMAIL,
      subject: `Nouveau message de ${name}`,
      replyTo: email,
      text: `Nom: ${name}\nEmail: ${email}\nMessage: ${message}`,
    });
    if (error) {
      console.error("contact form: Resend error", error);
      return { success: false };
    }
    return { success: true };
  } catch (err) {
    console.error("contact form:", err);
    return { success: false };
  }
}
