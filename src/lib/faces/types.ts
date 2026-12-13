export interface PhotoHit {
  photoId: string;
  similarity: number;
}
export interface GuestHit {
  guestId: string;
  similarity: number;
}

/**
 * Face matching, one collection per wedding.
 * - A guest's consented selfie is indexed once; we return the photos they appear in.
 * - Each new event photo is indexed; we return the guests found in it.
 * Both directions are needed because selfies and photos arrive in any order.
 */
export interface FaceMatcher {
  readonly name: "mock" | "rekognition";
  indexGuestSelfie(weddingId: string, guestId: string, image: Buffer, contentType: string): Promise<PhotoHit[]>;
  indexPhoto(weddingId: string, photoId: string, image: Buffer, contentType: string): Promise<GuestHit[]>;
  removeGuest(weddingId: string, guestId: string): Promise<void>;
  removePhoto(weddingId: string, photoId: string): Promise<void>;
  deleteWedding(weddingId: string): Promise<void>;
}
