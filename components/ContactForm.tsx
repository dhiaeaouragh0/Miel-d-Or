"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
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

  const input = "mt-1 w-full rounded-md border border-gold/30 px-3 py-2 focus-ring bg-white";

  return (
    <form ref={formRef} action={action} className="bg-white border border-gold/10 rounded-xl p-6 space-y-4 h-fit">
      <div>
        <label className="text-sm font-medium text-espresso">{t("formName")}</label>
        <input name="name" required maxLength={100} autoComplete="name" className={input} />
      </div>
      <div>
        <label className="text-sm font-medium text-espresso">{t("formEmail")}</label>
        <input name="email" required type="email" maxLength={200} autoComplete="email" className={input} />
      </div>
      <div>
        <label className="text-sm font-medium text-espresso">{t("formMessage")}</label>
        <textarea name="message" required rows={4} maxLength={5000} className={input} />
      </div>

      {state === "sent" && (
        <p className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-md px-3 py-2">{t("sent")}</p>
      )}
      {state === "error" && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{t("sendError")}</p>
      )}

      <button
        type="submit"
        disabled={state === "sending"}
        className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {state === "sending" && <Loader2 className="w-4 h-4 animate-spin" />}
        {t("send")}
      </button>
    </form>
  );
}
