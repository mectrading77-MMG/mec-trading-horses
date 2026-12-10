import "server-only";
import type { Locale } from "@/types/horse";

export const locales: Locale[] = ["ar", "en", "fr"];
export const defaultLocale: Locale = "en";
export const rtlLocales: Locale[] = ["ar"];

export function dirFor(locale: Locale) {
  return rtlLocales.includes(locale) ? "rtl" : "ltr";
}

const dictionaries = {
  en: () => import("./dictionaries/en.json").then((m) => m.default),
  fr: () => import("./dictionaries/fr.json").then((m) => m.default),
  ar: () => import("./dictionaries/ar.json").then((m) => m.default)
};

export async function getDictionary(locale: Locale) {
  // Runtime route params are untrusted: crawlers and malformed URLs can
  // reach [locale] with a value outside the Locale union. Never invoke an
  // undefined dictionary loader; fall back safely to English.
  const loader = dictionaries[locale as keyof typeof dictionaries] ?? dictionaries[defaultLocale];
  return loader();
}
