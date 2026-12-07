export type Locale = "ar" | "en" | "fr";

export type HorseStatus = "AVAILABLE" | "RESERVED" | "SOLD" | "ARCHIVED";
export type HorseSex = "MARE" | "STALLION" | "GELDING";
export type AnimalType = "HORSE" | "PONY";

export interface HorseTranslation {
  locale: Locale;
  name: string;
  positioning: string;
  personality?: string;
  training?: string;
  strengths?: string;
  experience?: string;
  suitability?: string;
  potential?: string;
  idealRider?: string;
}

export interface PedigreeEntry {
  position: string;
  name: string;
  breed?: string;
  photoUrl?: string;
  competitionNote?: string;
}

export interface CompetitionResult {
  competition: string;
  year: number;
  level: string;
  result: string;
  rider?: string;
  location?: string;
}

export interface MediaItem {
  type: "PHOTO" | "XRAY" | "VIDEO_GENERAL" | "VIDEO_COMPETITION" | "VIDEO_TRAINING";
  url: string;
  alt?: string;
  isCover?: boolean;
  credit?: string;
}

export interface DocumentItem {
  type:
    | "VETERINARY_EXAM"
    | "XRAY"
    | "VACCINATION"
    | "PASSPORT"
    | "REGISTRATION"
    | "COMPETITION_RECORD"
    | "PEDIGREE_DOCUMENT";
  label: string;
  url: string;
  downloadable: boolean;
}

export interface XrayImage {
  url: string;
  thumbUrl: string;
  label: string;
  bodyPart?: string;
}

export interface XraySet {
  takenOn: string;
  clinic?: string;
  images: XrayImage[];
  zipUrl?: string;
  zipSizeMb?: number;
}

export interface Horse {
  id: string;
  slug: string;
  animalType: AnimalType;
  breed: string;
  sex: HorseSex;
  dateOfBirth: string;
  heightCm?: number;
  color: string;
  jumpHeightCm: number;
  isYoungHorse?: boolean;
  maxHeightJumpedCm?: number;
  competitionLevel?: string;
  registrationNo?: string;
  passportNo?: string;
  askingPriceAmount?: number;
  priceAmount?: number;
  priceCurrency: string;
  priceOnRequest: boolean;
  status: HorseStatus;
  locationLabel: string;
  featuredOnHome: boolean;
  featuredStory: boolean;
  highlights: string[];
  photosAreRepresentative?: boolean;
  trust: {
    vetDocs: boolean;
    xrays: boolean;
    pedigreeDocs: boolean;
    transport: boolean;
  };
  translations: Record<Locale, HorseTranslation>;
  media: MediaItem[];
  documents: DocumentItem[];
  xrays?: XraySet;
  competitionResults: CompetitionResult[];
  pedigree: PedigreeEntry[];
}
