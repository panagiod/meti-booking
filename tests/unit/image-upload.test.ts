import { describe, expect, it } from "vitest";
import {
  detectImageType,
  extensionForImageType,
  isOwnedBlobUrl,
} from "@/lib/image-upload";

describe("image upload validation", () => {
  it("detects JPEG, PNG, and WebP magic bytes", () => {
    expect(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0x00]))).toBe("image/jpeg");
    expect(
      detectImageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    ).toBe("image/png");
    const webp = Buffer.alloc(12);
    webp.write("RIFF", 0);
    webp.write("WEBP", 8);
    expect(detectImageType(webp)).toBe("image/webp");
    expect(detectImageType(Buffer.from("not-an-image"))).toBeNull();
  });

  it("maps detected types to safe extensions", () => {
    expect(extensionForImageType("image/jpeg")).toBe("jpg");
    expect(extensionForImageType("image/png")).toBe("png");
    expect(extensionForImageType("image/webp")).toBe("webp");
  });

  it("only treats matching Vercel Blob URLs as owned", () => {
    expect(
      isOwnedBlobUrl(
        "https://abc.blob.vercel-storage.com/uploads/avatars/user-1-uuid.jpg",
        "uploads/avatars",
        "user-1-"
      )
    ).toBe(true);
    expect(
      isOwnedBlobUrl(
        "https://evil.example/uploads/avatars/user-1-uuid.jpg",
        "uploads/avatars",
        "user-1-"
      )
    ).toBe(false);
    expect(
      isOwnedBlobUrl(
        "https://abc.blob.vercel-storage.com/uploads/blog/other.jpg",
        "uploads/avatars"
      )
    ).toBe(false);
  });
});
