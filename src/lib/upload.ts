import { put } from "@vercel/blob";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "./prisma";

export const MAX_UPLOAD_SIZE = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/heic",
  "image/heif",
];

export const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

export const ALLOWED_TYPES = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_VIDEO_TYPES];

export type UploadKind = "post" | "story" | "profile" | "general";

export function validateMediaFile(file: File) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return "Supported: JPEG, PNG, WebP, GIF, HEIC, MP4, WebM";
  }
  if (file.size > MAX_UPLOAD_SIZE) {
    return "File must be under 10 MB";
  }
  return null;
}

export function getMediaCategory(mimeType: string): "image" | "video" {
  return mimeType.startsWith("video/") ? "video" : "image";
}

function getBlobToken(): string | undefined {
  return process.env.BLOB_READ_WRITE_TOKEN;
}

export async function saveToCloudStorage(
  file: File,
  userId: string,
  kind: UploadKind = "general"
): Promise<{ url: string; mediaId: string }> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
  const folder = kind === "general" ? "uploads" : kind;
  const filename = `${folder}/${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  let url: string;
  let pathname: string | null = null;

  const token = getBlobToken();

  if (token) {
    const blob = await put(filename, file, {
      access: "public",
      token,
      addRandomSuffix: false,
    });
    url = blob.url;
    pathname = blob.pathname;
  } else if (process.env.NODE_ENV !== "production") {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const localName = filename.replace(/\//g, "-");
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, localName), buffer);
    url = `/uploads/${localName}`;
  } else {
    throw new Error(
      "Cloud storage not configured. Set BLOB_READ_WRITE_TOKEN in Vercel."
    );
  }

  const media = await prisma.media.create({
    data: {
      userId,
      url,
      pathname,
      mimeType: file.type,
      size: file.size,
      kind,
      category: getMediaCategory(file.type),
    },
  });

  return { url, mediaId: media.id };
}

/** @deprecated use validateMediaFile */
export function validateImageFile(file: File) {
  return validateMediaFile(file);
}

/** @deprecated use saveToCloudStorage */
export async function saveUploadedImage(file: File, userId: string) {
  const { url } = await saveToCloudStorage(file, userId, "general");
  return url;
}
