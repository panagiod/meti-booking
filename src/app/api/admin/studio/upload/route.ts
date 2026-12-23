import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { requireAdminSession } from "@/lib/admin-auth";
import { getStudioContent, saveStudioContent } from "@/lib/studio-content-server";
import { requireBlobStorageInProduction } from "@/lib/blob-storage";
import { put, del } from "@vercel/blob";
import { v4 as uuidv4 } from "uuid";
import {
  detectImageType,
  extensionForImageType,
  isAllowedImageType,
  isOwnedBlobUrl,
} from "@/lib/image-upload";

export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAdminSession();
    if ("error" in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const imageKey = formData.get("imageKey") as string | null;
    const oldUrl = formData.get("oldUrl") as string | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    try {
      requireBlobStorageInProduction();
    } catch {
      return NextResponse.json(
        {
          error:
            "Image uploads require BLOB_READ_WRITE_TOKEN in production. Configure Vercel Blob or a persistent volume.",
        },
        { status: 503 }
      );
    }

    if (!imageKey || !["hero", "reformer"].includes(imageKey)) {
      return NextResponse.json({ error: "Invalid imageKey" }, { status: 400 });
    }

    if (!isAllowedImageType(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Allowed: JPEG, PNG, WebP" },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File must be smaller than 5MB" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedType = detectImageType(buffer);
    if (!detectedType || detectedType !== file.type) {
      return NextResponse.json(
        { error: "Invalid file type. Allowed: JPEG, PNG, WebP" },
        { status: 400 }
      );
    }

    const extension = extensionForImageType(detectedType);
    const fileName = `${imageKey}-${uuidv4()}.${extension}`;

    let url: string;
    const content = await getStudioContent();
    const imageField = imageKey === "hero" ? "heroImage" : "reformerImage";
    const currentUrl = content[imageField];

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`uploads/studio/${fileName}`, buffer, {
        access: "public",
        contentType: detectedType,
      });
      url = blob.url;

      if (oldUrl && oldUrl === currentUrl && isOwnedBlobUrl(oldUrl, "uploads/studio")) {
        try {
          await del(oldUrl);
        } catch (deleteError) {
          console.error("Error deleting old studio image:", deleteError);
        }
      }
    } else {
      const uploadDir = join(process.cwd(), "public/uploads/studio");
      await mkdir(uploadDir, { recursive: true });
      await writeFile(join(uploadDir, fileName), buffer);
      url = `/uploads/studio/${fileName}`;
    }
    const saved = await saveStudioContent({
      ...content,
      [imageField]: url,
    });

    return NextResponse.json(
      {
        url,
        content: saved,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[admin/studio/upload] POST error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
