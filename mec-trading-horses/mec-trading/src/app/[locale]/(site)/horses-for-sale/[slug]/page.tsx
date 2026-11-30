import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Locale } from "@/types/horse";
import { getDictionary } from "@/i18n/config";
import { getHorse, listHorses, ageFromDob, formatPriceRange, heightHands } from "@/lib/horses";
import HorseGallery from "@/components/HorseGallery";
import PedigreeTree from "@/components/PedigreeTree";
import CompetitionTable from "@/components/CompetitionTable";
import TrustBadges from "@/components/TrustBadges";
import ContactForm from "@/components/ContactForm";
import SectionHeading from "@/components/SectionHeading";
import XrayViewer from "@/components/XrayViewer";
import { catalogBandFor } from "@/lib/levels";
import { localizedAlternates } from "@/lib/seo";
import InquiryOptions from "@/components/InquiryOptions";
import ShareHorseButton from "@/components/ShareHorseButton";
import FavoriteStar from "@/components/FavoriteStar";

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  const horses = await listHorses();
  return horses.map((h) => ({ slug: h.slug }));
}

export async function generateMetadata({
  params
}: {
  params: { locale: Locale; slug: string };
}): Promise<Metadata> {
  const horse = await getHorse(params.slug);
  if (!horse) return {};
  const t = horse.translations[params.locale] ?? horse.translations.en;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.mechorses.com";
  const coverImage = horse.media.find((media) => media.isCover && media.type === "PHOTO") ?? horse.media.find((media) => media.type === "PHOTO");
  const shareImageUrl = coverImage?.url
    ? new URL(coverImage.url, siteUrl).toString()
    : new URL("/og-image.jpg", siteUrl).toString();

  return {
    title: `${t.name} — ${horse.breed}`,
    description: t.positioning,
    alternates: localizedAlternates(params.locale, `/horses-for-sale/${horse.slug}`),
    openGraph: {
      type: "website",
      url: `${siteUrl}/${params.locale}/horses-for-sale/${horse.slug}?share=cover-v3`,
      title: t.name,
      description: t.positioning,
      images: [{ url: shareImageUrl, secureUrl: shareImageUrl, width: 1200, height: 630, type: "image/png", alt: t.name }]
    },
    twitter: {
      card: "summary_large_image",
      title: t.name,
      description: t.positioning,
      images: [{ url: shareImageUrl, alt: t.name }]
    }
  };
}

export default async function HorseDetailPage({
  params
}: {
  params: { locale: Locale; slug: string };
}) {
  const dict = await getDictionary(params.locale);
  const horse = await getHorse(params.slug);
  if (!horse) notFound();

  const t = horse.translations[params.locale] ?? horse.translations.en;
  const price = formatPriceRange(horse.priceAmount, horse.priceCurrency, horse.priceOnRequest, params.locale);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.mechorses.com";

  const productUrl = `${siteUrl}/${params.locale}/horses-for-sale/${horse.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${productUrl}#product`,
    name: t.name,
    description: t.positioning,
    image: horse.media.map((m) => m.url),
    sku: horse.id,
    category: "Show jumping horse",
    brand: { "@id": "https://www.mechorses.com/#organization" },
    additionalProperty: [
      { "@type": "PropertyValue", name: "Breed", value: horse.breed },
      { "@type": "PropertyValue", name: "Sex", value: horse.sex },
      { "@type": "PropertyValue", name: "Colour", value: horse.color },
      ...(horse.heightCm ? [{ "@type": "PropertyValue", name: "Height", value: `${horse.heightCm} cm` }] : []),
    ],
    ...(horse.priceAmount !== undefined && !horse.priceOnRequest
      ? {
          offers: {
            "@type": "Offer",
            url: productUrl,
            price: horse.priceAmount,
            priceCurrency: horse.priceCurrency,
            availability:
              horse.status === "AVAILABLE"
                ? "https://schema.org/InStock"
                : horse.status === "RESERVED"
                ? "https://schema.org/LimitedAvailability"
                : "https://schema.org/SoldOut",
            seller: { "@id": "https://www.mechorses.com/#organization" }
          }
        }
      : {})
  };

  const descriptionFields: Array<{ label: string; value?: string }> = [
    { label: "Personality", value: t.personality },
    { label: "Training", value: t.training },
    { label: "Strengths", value: t.strengths },
    { label: "Experience", value: t.experience },
    { label: "Suitability", value: t.suitability },
    { label: "Potential", value: t.potential },
    { label: "Ideal rider", value: t.idealRider }
  ].filter((f) => f.value);

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-editorial px-6 pt-6 lg:px-10">
        <Link
          href={`/${params.locale}/horses-for-sale`}
          className="inline-flex min-h-11 items-center gap-2 border border-charcoal-line px-4 py-2 font-mono text-[10px] uppercase tracking-eyebrow text-charcoal/70 transition-colors hover:border-gold hover:text-gold"
        >
          <span aria-hidden="true">←</span>
          {params.locale === "fr" ? "Retour au catalogue" : params.locale === "ar" ? "العودة إلى الكتالوج" : "Back to Catalogue"}
        </Link>
      </div>

      <HorseGallery
        media={horse.media}
        name={t.name}
      />

      <div className="mx-auto max-w-editorial px-6 py-12 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="eyebrow">
                  {dict.horse.discipline} · {horse.isYoungHorse ? "Young Horse" : catalogBandFor(horse.jumpHeightCm).label}
                </p>
                <h1 className="mt-2 font-display text-4xl italic text-charcoal">{t.name}</h1>
                <p className="mt-3 max-w-xl text-charcoal/70">{t.positioning}</p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <FavoriteStar
                    horseId={horse.id}
                    inline
                    label={params.locale === "fr" ? "Ajouter aux favoris" : params.locale === "ar" ? "أضف إلى المفضلة" : "Add to favorites"}
                    removeLabel={params.locale === "fr" ? "Retirer des favoris" : params.locale === "ar" ? "إزالة من المفضلة" : "Remove from favorites"}
                  />
                  <ShareHorseButton
                    title={t.name}
                    label={params.locale === "fr" ? "Partager" : params.locale === "ar" ? "مشاركة" : "Share"}
                    copiedLabel={params.locale === "fr" ? "Lien copié" : params.locale === "ar" ? "تم نسخ الرابط" : "Link copied"}
                    errorLabel={params.locale === "fr" ? "Impossible de partager" : params.locale === "ar" ? "تعذرت المشاركة" : "Unable to share"}
                    shareUrl={`/${params.locale}/horses-for-sale/${horse.slug}?share=cover-v2`}
                  />
                </div>
              </div>
              <div className="text-right">
                <p className="font-display text-2xl text-gold">{price ?? "—"}</p>
                <p className="mt-1 flex items-center justify-end gap-2 font-mono text-[11px] uppercase tracking-eyebrow text-charcoal/50">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${horse.status === "AVAILABLE" ? "bg-[#B6FF00]" : horse.status === "RESERVED" ? "bg-[#FF8C00]" : "bg-[#FF2B2B]"}`}
                    aria-hidden="true"
                  />
                  {dict.horse.statusLabel[horse.status]}
                </p>
              </div>
            </div>

            <div className="mt-10">
              <TrustBadges trust={horse.trust} hasResults={horse.competitionResults.length > 0} dict={dict} />
            </div>

            {/* Basic info */}
            <section className="mt-14">
              <SectionHeading eyebrow={dict.detail.basicInfo} title="" />
              <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
                {[
                  [dict.horse.breed, horse.breed],
                  [dict.horse.sex, dict.horse.sexLabel[horse.sex]],
                  [dict.horse.age, `${ageFromDob(horse.dateOfBirth)} ${dict.horse.years}`],
                  [dict.horse.height, horse.heightCm ? heightHands(horse.heightCm) : "—"],
                  [dict.detail.color, horse.color],
                  [dict.horse.location, horse.locationLabel],
                  ...(horse.registrationNo ? [[dict.detail.registration, horse.registrationNo]] : [])
                ].map(([label, value]) => (
                  <div key={label as string}>
                    <dt className="font-mono text-[10px] uppercase tracking-eyebrow text-charcoal/40">{label}</dt>
                    <dd className="mt-1 text-charcoal">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <div className="mt-10 flex flex-wrap items-center gap-3 border-y border-charcoal-line py-6">
              <div className="mr-2">
                <p className="font-display text-lg text-gold">{price ?? "—"}</p>
                <InquiryOptions horseName={t.name} label={dict.horse.inquireHorse} />
              </div>
              <a
                href="#contact"
                className="border border-charcoal-line px-6 py-3 font-mono text-[11px] uppercase tracking-eyebrow text-charcoal/70 transition-colors duration-400 hover:border-gold hover:text-gold"
              >
                {dict.detail.requestViewing}
              </a>
            </div>

            {/* Description */}
            {descriptionFields.length > 0 && (
              <section className="mt-14">
                <SectionHeading eyebrow={dict.detail.description} title="" />
                <div className="mt-8 space-y-5">
                  {descriptionFields.map((f) => (
                    <p key={f.label} className="text-charcoal/80">
                      <span className="font-mono text-[10px] uppercase tracking-eyebrow text-gold">{f.label} — </span>
                      {f.value}
                    </p>
                  ))}
                </div>
              </section>
            )}

            {/* Pedigree */}
            {horse.pedigree.length > 0 && (
              <section className="mt-14">
                <SectionHeading eyebrow={dict.detail.pedigree} title={t.name} />
                <div className="mt-8">
                  <PedigreeTree entries={horse.pedigree} dict={dict} />
                </div>
              </section>
            )}

            {/* Competition history */}
            {horse.competitionResults.length > 0 && (
              <section className="mt-14">
                <SectionHeading eyebrow={dict.detail.competitionHistory} title="" />
                <div className="mt-8">
                  <CompetitionTable results={horse.competitionResults} dict={dict} />
                </div>
              </section>
            )}

            {/* Health & documents */}
            <section className="mt-14">
              <SectionHeading eyebrow={dict.detail.healthDocuments} title="" />
              {horse.media.some((item) => item.type === "XRAY") && (
                <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {horse.media.filter((item) => item.type === "XRAY").map((item, index) => (
                    <a key={`${item.url}-${index}`} href={item.url} target="_blank" rel="noreferrer" className="group block overflow-hidden border border-charcoal-line bg-charcoal p-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">
                      <img src={item.url} alt={item.alt || `X-ray ${index + 1}`} className="h-44 w-full object-contain transition-transform group-hover:scale-[1.02]" />
                      <span className="mt-2 block text-center font-mono text-[10px] uppercase tracking-eyebrow text-ivory/80">Open full size · X-ray {index + 1}</span>
                    </a>
                  ))}
                </div>
              )}
              {horse.xrays && (
                <div className="mt-8">
                  <XrayViewer set={horse.xrays} dict={dict} locale={params.locale} />
                </div>
              )}
              <ul className="mt-8 divide-y divide-charcoal-line border-y border-charcoal-line">
                {horse.documents.map((doc) => (
                  <li key={doc.label} className="flex items-center justify-between py-4">
                    <span className="text-charcoal">{doc.label}</span>
                    {doc.downloadable ? (
                      <a href={doc.url} download className="font-mono text-[11px] uppercase tracking-eyebrow text-gold underline underline-offset-4">
                        Download
                      </a>
                    ) : (
                      <span className="font-mono text-[11px] uppercase tracking-eyebrow text-charcoal/40">
                        {doc.type === "XRAY" ? dict.detail.xraysOnRequest : dict.detail.downloadNotAvailable}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            {/* Location */}
            <section className="mt-14">
              <SectionHeading eyebrow={dict.detail.locationTitle} title={horse.locationLabel} />
              <p className="mt-4 max-w-lg text-sm text-charcoal/50">{dict.detail.locationNote}</p>
            </section>
          </div>

          {/* Contact sidebar */}
          <aside id="contact" className="h-fit border border-charcoal-line p-6 lg:sticky lg:top-28">
            <h2 className="font-display text-xl italic text-charcoal">{dict.detail.contactFormTitle}</h2>
            <div className="mt-6">
              <ContactForm locale={params.locale} dict={dict} horseId={horse.id} horseName={t.name} />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
