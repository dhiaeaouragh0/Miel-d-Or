"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { sendContact } from "@/lib/contact";

export function ContactForm() {
  const t = useTranslations("Contact");
  const formRef = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function action(formData: FormData) {
    setState("sending");
    try {
      const res = await sendContact(formData);
      if (res.success) {
        formRef.current?.reset();
        setState("sent");
      } else {
        setState("error");
      }
    } catch {
      setState("error");
    }
  }

  return (
    <form ref={formRef} action={action} className="grid gap-5">
      <div>
        <label htmlFor="c-nom" className="font-semibold">{t("formName")}</label>
        <input id="c-nom" name="name" required maxLength={100} autoComplete="name" className="field" />
      </div>
      <div>
        <label htmlFor="c-email" className="font-semibold">{t("formEmail")}</label>
        <input id="c-email" name="email" required type="email" dir="ltr" maxLength={200} autoComplete="email" className="field rtl:text-end" />
      </div>
      <div>
        <label htmlFor="c-message" className="font-semibold">{t("formMessage")}</label>
        <textarea id="c-message" name="message" required rows={5} maxLength={5000} className="field" />
      </div>
      <div aria-live="polite">
        {state === "sent" && <p className="rounded-2xl bg-[#DDEFE2] px-4 py-3 font-medium text-[#17492D]">{t("sent")}</p>}
        {state === "error" && <p className="rounded-2xl bg-[#FCE4E0] px-4 py-3 font-medium text-[#8A100B]">{t("sendError")}</p>}
      </div>
      <button type="submit" disabled={state === "sending"} className="btn-ink justify-self-start">
        {state === "sending" ? t("sending") : t("send")}
      </button>
    </form>
  );
}
