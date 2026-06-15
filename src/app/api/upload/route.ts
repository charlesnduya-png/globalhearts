import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  getMediaCategory,
  saveToCloudStorage,
  validateAudioFile,
  validateMediaFile,
  type UploadKind,
} from "@/lib/upload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized — please log out and log back in" },
      { status: 401 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const kind = (formData.get("kind") as UploadKind) || "general";

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const error =
      kind === "music" ? validateAudioFile(file) : validateMediaFile(file);
    if (error) {
      return NextResponse.json({ error }, { status: 400 });
    }

    const { url, mediaId } = await saveToCloudStorage(file, session.id, kind);

    return NextResponse.json({
      url,
      mediaId,
      category: getMediaCategory(file.type),
    });
  } catch (error) {
    console.error("Upload error:", error);
    const message = error instanceof Error ? error.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
