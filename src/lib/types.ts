export type ThemeId = "midnight-city" | "bollywood-premiere" | "cricket-final";

export interface WeddingFunction {
  id: string;
  name: string;
  /** Local date-time in the wedding's time zone, "YYYY-MM-DDTHH:mm" */
  datetime: string;
  place: string;
  note?: string;
}

export interface CastMember {
  name: string;
  role: string;
}

export interface Partner {
  name: string;
  family?: string;
}

export interface Brand {
  /** White-label name shown on invites and galleries, e.g. the photographer's studio */
  studioName: string;
  contact?: string;
  accent?: string;
}

export interface Wedding {
  id: string;
  slug: string;
  theme: ThemeId;
  partnerA: Partner;
  partnerB: Partner;
  /** Opening credit, e.g. "The Sharma & Kapoor families present" */
  presenter: string;
  teaser: string;
  closingLine: string;
  hashtag?: string;
  /** Main ceremony, local "YYYY-MM-DDTHH:mm" */
  date: string;
  /** IANA time zone used for the countdown, default Asia/Kolkata */
  timeZone: string;
  functions: WeddingFunction[];
  venue: { name: string; address: string; mapUrl: string };
  cast: CastMember[];
  /** File keys of the couple's story photos */
  storyPhotos: string[];
  brand: Brand;
  /** Secret that lets a photographer bulk-upload without the couple's dashboard */
  photographerKey: string;
  /** Set once selfies and face data were deleted after the retention period */
  faceDataDeletedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/** Where face matching stands; missing means done (records from before this field). */
export type MatchState = "pending" | "done" | "failed" | "skipped";

export type Attending = "yes" | "no" | "maybe";

export interface Guest {
  id: string; // unguessable, doubles as the guest's gallery token
  weddingId: string;
  name: string;
  phone: string;
  attending: Attending;
  headcount: number;
  functionIds: string[];
  message?: string;
  /** File key of the selfie, only kept when consent was given */
  selfieKey?: string;
  consent: boolean;
  consentAt?: string;
  matchState?: MatchState;
  /** Sent by the form, so pressing Send again after an error doesn't add a second reply */
  submissionId?: string;
  createdAt: string;
}

export type PhotoSource = "photographer" | "guest" | "story";
export type PhotoStatus = "pending" | "approved" | "hidden";

export interface Photo {
  id: string;
  weddingId: string;
  key: string;
  contentType: string;
  /** Small JPEG for grids and a screen-size JPEG for viewing; missing on seeded photos */
  thumbKey?: string;
  previewKey?: string;
  matchState?: MatchState;
  source: PhotoSource;
  status: PhotoStatus;
  uploaderName?: string;
  caption?: string;
  /** Seed-only: guest ids drawn into a sample photo, used by the mock matcher */
  demoFaces?: string[];
  createdAt: string;
}

export interface FaceMatch {
  weddingId: string;
  photoId: string;
  guestId: string;
  similarity: number;
}
