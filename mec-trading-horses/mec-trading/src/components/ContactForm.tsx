"use client";

import { useState } from "react";
import type { Locale } from "@/types/horse";
import CountryPhoneFields from "@/components/CountryPhoneFields";
import { emailLink, whatsappLink } from "@/lib/whatsapp";

const inputClass =
  "w-full border border-charcoal-line bg-transparent px-4 py-3 text-sm text-charcoal placeholder:text-charcoal/40 focus:border-gold";

const SERVICE_KEYS = [
  "selection",
  "sales",
  "prePurchase",
  "vetCoordination",
  "documentation",
  "transport",
  "export",
  "viewing",
  "afterSale"
] as const;

export default function ContactForm({
  dict,
  locale = "en",
  horseId,
  horseName,
  horses = [],
  initialService = ""
}: {
  dict: any;
  locale?: Locale;
  horseId?: string;
  horseName?: string;
  horses?: { id: string; name: string }[];
  initialService?: string;
}) {
  const ui: Record<Locale, { selectService: string; selectHorse: string; viewingDate: string; sendVia: string; email: string; whatsapp: string; error: string; name: string; country: string; phone: string; service: string; horse: string; message: string }> = {
    en: { selectService: "Select a service", selectHorse: "Select a horse", viewingDate: "Select a viewing date", sendVia: "Send inquiry via", email: "Email", whatsapp: "WhatsApp", error: "Something went wrong — please try again or contact us directly.", name: "Name", country: "Country", phone: "Phone", service: "Service", horse: "Horse", message: "Message" },
    fr: { selectService: "Choisissez un service", selectHorse: "Choisissez un cheval", viewingDate: "Choisissez une date de visite", sendVia: "Envoyer la demande via", email: "E-mail", whatsapp: "WhatsApp", error: "Une erreur s’est produite. Réessayez ou contactez-nous directement.", name: "Nom", country: "Pays", phone: "Téléphone", service: "Service", horse: "Cheval", message: "Message" },
    ar: { selectService: "اختر الخدمة", selectHorse: "اختر حصانًا", viewingDate: "اختر موعد المعاينة", sendVia: "إرسال الاستفسار عبر", email: "البريد الإلكتروني", whatsapp: "واتساب", error: "حدث خطأ. يُرجى المحاولة مجددًا أو التواصل معنا مباشرةً.", name: "الاسم", country: "الدولة", phone: "الهاتف", service: "الخدمة", horse: "الحصان", message: "الرسالة" },
  };
  const labels = ui[locale] ?? ui.en;
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [service, setService] = useState(initialService);
  const [selectedHorse, setSelectedHorse] = useState("");
  const [viewingDate, setViewingDate] = useState("");
  const [sendMethod, setSendMethod] = useState<"email" | "whatsapp" | "">("");
  const [contactUrls, setContactUrls] = useState<{ whatsapp: string; email: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form.entries());
    const contactMessage = [
      "New MEC HORSES website inquiry",
      `Name: ${String(payload.name ?? "")}`,
      `Email: ${String(payload.email ?? "")}`,
      `Phone: ${String(payload.phone ?? "")}`,
      `Country: ${String(payload.country ?? "")}`,
      `Service: ${String(payload.service ?? "")}`,
      `Horse: ${String(payload.lookingFor || horseName || "—")}`,
      `Viewing date: ${String(payload.viewingDate || "—")}`,
      `Message: ${String(payload.message ?? "")}`
    ].join("\\n");

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          country: payload.country,
          service: payload.service,
          message: payload.message,
          lookingFor: payload.lookingFor || horseName || "",
          viewingDate: payload.viewingDate || "",
          horseId: horseId || "",
          locale,
          source: "website-contact-form",
          preferredContact: sendMethod || "email"
        })
      });
      if (!response.ok) throw new Error("Could not save inquiry");
      const subject = `MEC HORSES — ${String(payload.service ?? "Website")} inquiry`;
      setContactUrls({ whatsapp: whatsappLink(contactMessage), email: emailLink(subject, contactMessage) });
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div className="border border-hunter bg-hunter/5 p-8 text-center">
        <p className="font-display text-xl italic text-hunter">{dict.form.sentTitle}</p>
        <p className="mt-2 text-sm text-charcoal/60">{dict.form.sentText}</p>
        {contactUrls && <div className="mt-5 flex flex-wrap justify-center gap-3"><a href={contactUrls.whatsapp} target="_blank" rel="noreferrer" className="bg-[#1f8f55] px-5 py-3 font-mono text-xs uppercase tracking-wider text-white">WhatsApp</a><a href={contactUrls.email} className="border border-hunter px-5 py-3 font-mono text-xs uppercase tracking-wider text-hunter">Email</a></div>}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      {horseName && <input type="hidden" name="lookingForHorse" value={horseName} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <input required name="name" placeholder={dict.form.name} className={inputClass} />
        <input required type="email" name="email" placeholder={dict.form.email} className={inputClass} />
      </div>
      <CountryPhoneFields locale={locale} inputClass={inputClass} />

      <select
        required
        name="service"
        value={service}
        onChange={(e) => setService(e.target.value)}
        aria-label={labels.service}
        className={`${inputClass} appearance-none`}
      >
        <option value="" disabled>
          {labels.selectService}
        </option>
        {SERVICE_KEYS.map((key) => (
          <option key={key} value={key}>
            {dict.services.list[key].title}
          </option>
        ))}
      </select>

      {service === "selection" && horses.length > 0 && (
        <select
          required
          name="lookingFor"
          value={selectedHorse}
          onChange={(e) => setSelectedHorse(e.target.value)}
          aria-label={labels.horse}
          className={`${inputClass} appearance-none`}
        >
          <option value="" disabled>
            {labels.selectHorse}
          </option>
          {horses.map((horse) => (
            <option key={horse.id} value={horse.name}>
              {horse.name}
            </option>
          ))}
          <option value="NOT_LISTED">Not listed</option>
        </select>
      )}
      {service === "viewing" && (
        <div className="relative w-full min-w-0">
          <input
            required
            type="date"
            name="viewingDate"
            aria-label={labels.viewingDate}
            className={`${inputClass} box-border !w-full !min-w-0 !max-w-none appearance-none pr-12 text-left [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-3 [&::-webkit-calendar-picker-indicator]:h-5 [&::-webkit-calendar-picker-indicator]:w-5`}
            value={viewingDate}
            onChange={(e) => setViewingDate(e.target.value)}
          />
          {!viewingDate && (
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-charcoal/40">
              {labels.viewingDate}
            </span>
          )}
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-charcoal/60">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="3" y="4" width="18" height="17" rx="2" />
              <path d="M16 2v4M8 2v4M3 9h18" />
            </svg>
          </span>
        </div>
      )}
      <textarea required name="message" rows={4} placeholder={dict.form.message} className={inputClass} />

      <div className="grid gap-3">
        <p className="font-mono text-[10px] uppercase tracking-eyebrow text-charcoal/50">{labels.sendVia}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center gap-3 border border-charcoal-line px-4 py-3 text-sm">
            <input required type="radio" name="sendMethod" value="email" checked={sendMethod === "email"} onChange={() => setSendMethod("email")} />
            <span>{labels.email} — contact.mechorses@gmail.com</span>
          </label>
          <label className="flex cursor-pointer items-center gap-3 border border-charcoal-line px-4 py-3 text-sm">
            <input required type="radio" name="sendMethod" value="whatsapp" checked={sendMethod === "whatsapp"} onChange={() => setSendMethod("whatsapp")} />
            <span>{labels.whatsapp} — +33 6 18 31 35 30</span>
          </label>
        </div>
      </div>

      <button
        type="submit"
        disabled={status === "sending"}
        className="mt-2 bg-charcoal px-6 py-3 font-mono text-[11px] uppercase tracking-eyebrow text-ivory transition-colors duration-400 hover:bg-hunter disabled:opacity-60"
      >
        {status === "sending" ? "…" : dict.form.send}
      </button>
      {status === "error" && (
        <p className="text-sm text-red-700">{labels.error}</p>
      )}
    </form>
  );
}
