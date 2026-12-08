import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const InquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(40),
  country: z.string().trim().min(2).max(80),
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

    return NextResponse.json({ ok: true, id: inquiry.id, saved: true }, { status: 201 });
  } catch (error) {
    console.error("Inquiry persistence failed:", error);
    return NextResponse.json({ error: "Could not save inquiry. Please contact MEC HORSES directly." }, { status: 500 });
  }
}
