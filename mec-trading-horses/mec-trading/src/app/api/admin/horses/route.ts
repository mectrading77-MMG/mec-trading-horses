import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

const optionalNumber = z.preprocess((value) => value === "" || value === null ? undefined : value, z.coerce.number().int().optional());
const optionalText = z.preprocess((value) => value === "" || value == null ? undefined : value, z.string().optional());

const HorseInputSchema = z.object({
  nameEn: z.string().trim().optional().default("Unnamed horse"),
  breed: z.string().trim().optional().default("Not specified"),
  sex: z.enum(["MARE", "STALLION", "GELDING"]).optional().default("MARE"),
  dateOfBirth: z.string().optional().default("1900-01-01"),
  heightCm: optionalNumber,
  color: z.string().trim().optional().default("Not specified"),
  jumpHeightCm: z.preprocess((value) => value === "" || value == null ? 130 : value, z.coerce.number().int().min(80).max(170)).default(130),
  isYoungHorse: z.coerce.boolean().optional(),
  maxHeightJumpedCm: optionalNumber,
  competitionLevel: optionalText,
  askingPriceAmount: optionalNumber,
  priceAmount: optionalNumber,
  priceOnRequest: z.boolean().optional(),
  priceCurrency: z.string().optional().default("EUR"),
  locationLabel: z.string().trim().optional().default("Location not specified"),
  status: z.enum(["AVAILABLE", "RESERVED", "SOLD", "ARCHIVED"]).default("AVAILABLE"),
  registrationNo: optionalText,
  passportNo: optionalText,
  sireName: z.string().trim().optional(),
  damName: z.string().trim().optional(),
  sireSireName: z.string().trim().optional(),
  damSireName: z.string().trim().optional(),
  positioning: optionalText,
  personality: optionalText,
  training: optionalText,
  strengths: optionalText,
  experience: optionalText,
  suitability: optionalText,
  potential: optionalText,
  idealRider: optionalText,
  featuredOnHome: z.coerce.boolean().optional(),
  documentsPublic: z.coerce.boolean().optional(),
  trustVetDocs: z.coerce.boolean().optional(),
  trustXrays: z.coerce.boolean().optional(),
  trustPedigreeDocs: z.coerce.boolean().optional(),
  trustTransport: z.coerce.boolean().optional()
});

function slugify(name: string) {
  return name.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const slug = request.nextUrl.searchParams.get("slug");
  try {
    const horses = await db.horse.findMany({
      where: slug ? { slug } : undefined,
      include: { translations: true, media: { orderBy: { sortOrder: "asc" } }, documents: true, competitionResults: true, pedigreeEntries: true },
      orderBy: { updatedAt: "desc" }
    });
    if (slug && horses.length === 0) return NextResponse.json({ error: "Horse not found" }, { status: 404 });
    return NextResponse.json({ horses });
  } catch (error) {
    console.error("Admin horse list failed:", error);
    return NextResponse.json({ error: "Could not load horses" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const mediaAction = z.object({
    mediaAction: z.enum(["add", "delete", "setCover"]),
    horseSlug: z.string().min(1),
    mediaId: z.string().optional(),
    type: z.enum(["PHOTO", "XRAY", "VIDEO_GENERAL", "VIDEO_COMPETITION", "VIDEO_TRAINING"]).optional(),
    url: z.string().url().optional(),
    alt: z.string().optional(),
    isCover: z.boolean().optional()
  }).safeParse(body);
  if (mediaAction.success) {
    try {
      const horse = await db.horse.findUnique({ where: { slug: mediaAction.data.horseSlug }, select: { id: true } });
      if (!horse) return NextResponse.json({ error: "Horse not found" }, { status: 404 });
      if (mediaAction.data.mediaAction === "setCover") {
        if (!mediaAction.data.mediaId) return NextResponse.json({ error: "Media ID is required" }, { status: 400 });
        const selected = await db.media.findFirst({ where: { id: mediaAction.data.mediaId, horseId: horse.id, type: "PHOTO" }, select: { id: true } });
        if (!selected) return NextResponse.json({ error: "Choose a photo belonging to this horse" }, { status: 400 });
        await db.$transaction([
          db.media.updateMany({ where: { horseId: horse.id }, data: { isCover: false } }),
          db.media.update({ where: { id: selected.id }, data: { isCover: true } })
        ]);
      } else if (mediaAction.data.mediaAction === "delete") {
        if (!mediaAction.data.mediaId) return NextResponse.json({ error: "Media ID is required" }, { status: 400 });
        await db.media.delete({ where: { id: mediaAction.data.mediaId, horseId: horse.id } });
      } else {
        if (!mediaAction.data.url || !mediaAction.data.type) return NextResponse.json({ error: "Media URL and type are required" }, { status: 400 });
        if (mediaAction.data.isCover) await db.media.updateMany({ where: { horseId: horse.id }, data: { isCover: false } });
        await db.media.create({ data: { horseId: horse.id, type: mediaAction.data.type, url: mediaAction.data.url, alt: mediaAction.data.alt, isCover: mediaAction.data.isCover ?? false } });
      }
      return NextResponse.json({ ok: true });
    } catch (error) {
      console.error("Horse media update failed:", error);
      return NextResponse.json({ error: "Could not update horse media" }, { status: 500 });
    }
  }
  const statusUpdate = z.object({
    horseSlug: z.string().min(1),
    status: z.enum(["AVAILABLE", "RESERVED", "SOLD", "ARCHIVED"])
  }).safeParse(body);
  if (!statusUpdate.success) {
    const fullUpdate = z.object({ horseSlug: z.string().min(1), ...HorseInputSchema.partial().shape }).safeParse(body);
    if (!fullUpdate.success) return NextResponse.json({ error: fullUpdate.error.flatten() }, { status: 400 });
    const { horseSlug, ...input } = fullUpdate.data;
    try {
      const existing = await db.horse.findUniqueOrThrow({ where: { slug: horseSlug }, select: { id: true } });
      const horse = await db.horse.update({
        where: { slug: horseSlug },
        data: {
          breed: input.breed,
          sex: input.sex,
          dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : undefined,
          heightCm: input.heightCm,
          color: input.color,
          jumpHeightCm: input.jumpHeightCm,
          isYoungHorse: input.isYoungHorse,
          maxHeightJumpedCm: input.maxHeightJumpedCm,
          competitionLevel: input.competitionLevel,
          askingPriceAmount: input.askingPriceAmount,
          priceAmount: input.priceAmount,
          priceCurrency: input.priceCurrency,
          priceOnRequest: input.priceOnRequest ?? (input.priceAmount === undefined ? undefined : false),
          status: input.status,
          locationLabel: input.locationLabel,
          registrationNo: input.registrationNo,
          passportNo: input.passportNo,
          featuredOnHome: input.featuredOnHome,
          documentsPublic: input.documentsPublic,
          trustVetDocs: input.trustVetDocs,
          trustXrays: input.trustXrays,
          trustPedigreeDocs: input.trustPedigreeDocs,
          trustTransport: input.trustTransport,
          pedigreeEntries: (input.sireName !== undefined || input.damName !== undefined || input.sireSireName !== undefined || input.damSireName !== undefined)
            ? {
                deleteMany: { position: { in: ["sire", "dam", "sire.sire", "dam.sire"] } },
                create: [
                  ...(input.sireName ? [{ position: "sire", name: input.sireName }] : []),
                  ...(input.damName ? [{ position: "dam", name: input.damName }] : []),
                  ...(input.sireSireName ? [{ position: "sire.sire", name: input.sireSireName }] : []),
                  ...(input.damSireName ? [{ position: "dam.sire", name: input.damSireName }] : [])
                ]
              }
            : undefined,
          translations: (input.nameEn !== undefined || input.positioning !== undefined || input.personality !== undefined || input.training !== undefined || input.strengths !== undefined || input.experience !== undefined || input.suitability !== undefined || input.potential !== undefined || input.idealRider !== undefined)
            ? { upsert: {
                where: { horseId_locale: { horseId: existing.id, locale: "en" } },
                create: { locale: "en", name: input.nameEn ?? "Unnamed horse", positioning: input.positioning ?? "", personality: input.personality, training: input.training, strengths: input.strengths, experience: input.experience, suitability: input.suitability, potential: input.potential, idealRider: input.idealRider },
                update: { name: input.nameEn, positioning: input.positioning, personality: input.personality, training: input.training, strengths: input.strengths, experience: input.experience, suitability: input.suitability, potential: input.potential, idealRider: input.idealRider }
              } }
            : undefined
        },
        select: { slug: true, status: true }
      });
      return NextResponse.json({ ok: true, horse });
    } catch (error) {
      console.error("Horse update failed:", error);
      return NextResponse.json({ error: "Horse not found or database unavailable" }, { status: 500 });
    }
  }

  try {
    const horse = await db.horse.update({
      where: { slug: statusUpdate.data.horseSlug },
      data: { status: statusUpdate.data.status },
      select: { slug: true, status: true }
    });
    return NextResponse.json({ ok: true, horse });
  } catch (error) {
    console.error("Horse status update failed:", error);
    return NextResponse.json({ error: "Horse not found or database unavailable" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = HorseInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;
  const baseSlug = slugify(data.nameEn);
  const slug = baseSlug || `horse-${Date.now()}`;

  try {
    const horse = await db.horse.create({
      data: {
        slug,
        breed: data.breed,
        sex: data.sex,
        dateOfBirth: new Date(data.dateOfBirth),
        heightCm: data.heightCm,
        color: data.color,
        jumpHeightCm: data.jumpHeightCm,
        isYoungHorse: data.isYoungHorse ?? false,
        maxHeightJumpedCm: data.maxHeightJumpedCm,
        competitionLevel: data.competitionLevel,
        askingPriceAmount: data.askingPriceAmount,
        priceAmount: data.priceAmount,
        priceCurrency: data.priceCurrency,
        priceOnRequest: data.priceOnRequest ?? (data.priceAmount === undefined),
        status: data.status,
        locationLabel: data.locationLabel,
        registrationNo: data.registrationNo,
        passportNo: data.passportNo,
        featuredOnHome: data.featuredOnHome ?? false,
        documentsPublic: data.documentsPublic ?? false,
        trustVetDocs: data.trustVetDocs ?? false,
        trustXrays: data.trustXrays ?? false,
        trustPedigreeDocs: data.trustPedigreeDocs ?? false,
        trustTransport: data.trustTransport ?? false,
        translations: { create: [{ locale: "en", name: data.nameEn, positioning: data.positioning ?? "", personality: data.personality, training: data.training, strengths: data.strengths, experience: data.experience, suitability: data.suitability, potential: data.potential, idealRider: data.idealRider }] },
        pedigreeEntries: {
          create: [
            ...(data.sireName ? [{ position: "sire", name: data.sireName }] : []),
            ...(data.damName ? [{ position: "dam", name: data.damName }] : []),
            ...(data.sireSireName ? [{ position: "sire.sire", name: data.sireSireName }] : []),
            ...(data.damSireName ? [{ position: "dam.sire", name: data.damSireName }] : [])
          ]
        }
      },
      select: { id: true, slug: true, status: true }
    });
    return NextResponse.json({ ok: true, horse }, { status: 201 });
  } catch (error) {
    console.error("Horse creation failed:", error);
    return NextResponse.json({ error: "Could not create horse. Check whether this name already exists and the database is available." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = z.object({ horseSlug: z.string().min(1) }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "A valid horse slug is required" }, { status: 400 });
  try {
    await db.horse.delete({ where: { slug: parsed.data.horseSlug } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Horse deletion failed:", error);
    return NextResponse.json({ error: "Horse not found or database unavailable" }, { status: 500 });
  }
}
