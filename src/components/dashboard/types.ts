import type { Attending, PhotoSource, PhotoStatus } from "@/lib/types";

export interface GuestRow {
  id: string;
  name: string;
  phone: string;
  attending: Attending;
  headcount: number;
  functionIds: string[];
  message: string;
  hasSelfie: boolean;
  selfieUrl: string;
  matched: number;
  createdAt: string;
}

export interface FaceDataInfo {
  days: number;
  deleteOn: string;
  deleted: boolean;
}

export interface PhotoRow {
  id: string;
  thumb: string;
  source: PhotoSource;
  status: PhotoStatus;
  caption: string;
  uploaderName: string;
  matched: number;
}

export interface ShareUrls {
  invite: string;
  upload: string;
  photos: string;
  photographer: string;
  qrCard: string;
}
