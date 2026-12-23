import { describe, expect, it } from "vitest";
import { escapeHtml } from "@/lib/html-escape";

describe("escapeHtml", () => {
  it("escapes markup in names and cancel reasons", () => {
    expect(escapeHtml(`Ann <script>alert("x")</script> & Co`)).toBe(
      "Ann &lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; Co"
    );
  });
});
