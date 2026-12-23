import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { put, del } from "@vercel/blob";
import { v4 as uuidv4 } from "uuid";
import {
  detectImageType,
  extensionForImageType,
  isAllowedImageType,
  isOwnedBlobUrl,
} from "@/lib/image-upload";

export async function POST(request: NextRequest) {
  try {
    const headersList = await headers();
    const session = await auth.api.getSession({
      headers: headersList,
    });

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const oldUrl = formData.get("oldUrl") as string | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!isAllowedImageType(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Allowed: JPEG, PNG, WebP" },
        { status: 400 }
      );
    }

    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File must be smaller than 2MB" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedType = detectImageType(buffer);
    if (!detectedType || detectedType !== file.type) {
      return NextResponse.json(
        { error: "Invalid file type. Allowed: JPEG, PNG, WebP" },
        { status: 400 }
      );
    }

    const fileName = `${session.user.id}-${uuidv4()}.${extensionForImageType(detectedType)}`;
    const blob = await put(`uploads/avatars/${fileName}`, buffer, {
      access: "public",
      contentType: detectedType,
    });

    if (
      oldUrl &&
      oldUrl === session.user.image &&
      isOwnedBlobUrl(oldUrl, "uploads/avatars", `${session.user.id}-`)
    ) {
      try {
        await del(oldUrl);
      } catch (deleteError) {
        console.error("Error deleting old avatar:", deleteError);
      }
    }

    return NextResponse.json({ url: blob.url }, { status: 201 });
  } catch (error) {
    console.error("Error uploading avatar:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
