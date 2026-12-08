import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const InquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).optional().default(""),
  country: z.string().trim().max(80).optional().default(""),
  service: z.string().trim().min(1).max(80),
  message: z.string().trim().min(3).max(5000),
  lookingFor: z.string().trim().max(160).optional(),
  hasTrainer: z.string().optional(),
  viewingDate: z.string().optional(),
  horseId: z.string().optional(),
  locale: z.enum(["en", "fr", "ar"]).default("en"),
  source: z.string().max(120).optional().default("website"),
  preferredContact: z.enum(["email", "whatsapp"]).default("email")
});

async function notifyByEmail(subject: string, body: string) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.CRM_NOTIFICATION_EMAIL ?? "sales@mechorses.com";
  const from = process.env.RESEND_FROM_EMAIL;
  if (!key || !from) throw new Error("Email notification is not configured.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, text: body })
  });
  if (!response.ok) {
    const details = await response.text();
    console.error("CRM email notification failed:", details);
    throw new Error("Email provider rejected the notification.");
  }
}

async function notifyByWhatsApp(body: string) {
  const token = process.env.WHATSAPP_CLOUD_API_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const recipient = process.env.WHATSAPP_CRM_RECIPIENT;
  if (!token || !phoneNumberId || !recipient) {
    throw new Error("WhatsApp notification is not configured: required environment variables are missing.");
  }
  const response = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: recipient, type: "text", text: { body } })
  });
  if (!response.ok) {
    const details = await response.text();
    console.error("CRM WhatsApp notification failed:", details);
    throw new Error("WhatsApp Cloud API rejected the notification.");
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = InquirySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid submission", details: parsed.error.flatten() }, { status: 400 });

  const data = parsed.data;
  try {
    const inquiry = await db.inquiry.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        country: data.country || null,
        service: data.service,
        message: data.message,
        lookingFor: data.lookingFor || null,
        hasTrainer: data.hasTrainer ? data.hasTrainer === "yes" : null,
        viewingDate: data.viewingDate ? new Date(data.viewingDate) : null,
        horseId: data.horseId || null,
        locale: data.locale,
        source: data.source,
        preferredContact: data.preferredContact,
        status: "NEW"
      },
      select: { id: true, createdAt: true }
    });

    const notification = [
      "New MEC HORSES service application",
      `Name: ${data.name}`,
      `Email: ${data.email}`,
      `Phone: ${data.phone || "—"}`,
      `Country: ${data.country || "—"}`,
      `Preferred contact: ${data.preferredContact}`,
      `Service: ${data.service}`,
      `Horse: ${data.lookingFor || "—"}`,
      `Message: ${data.message}`,
      `Lead ID: ${inquiry.id}`
    ].join("\\n");

    // Notify through the contact channel selected by the applicant.
    try {
      if (data.preferredContact === "whatsapp") {
        await notifyByWhatsApp(notification);
      } else {
        await notifyByEmail("New MEC HORSES service application", notification);
      }
    } catch (notificationError) {
      console.error("Service application saved, but notification failed:", notificationError);
      return NextResponse.json({
        ok: true,
        id: inquiry.id,
        saved: true,
        notificationSent: false
      }, { status: 202 });
    }

    return NextResponse.json({ ok: true, id: inquiry.id, saved: true, notificationSent: true }, { status: 201 });
  } catch (error) {
    console.error("Inquiry persistence failed:", error);
    return NextResponse.json({ error: "Could not save inquiry. Please contact MEC HORSES directly." }, { status: 500 });
  }
}
