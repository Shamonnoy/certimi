import test from "node:test";
import assert from "node:assert/strict";
import {
  applyAiBackgroundToElements,
  computeAspectPreservingSize,
  MAX_AI_IMAGE_BYTES,
  mergeAiCertificateDesign,
  validateEditPrompt,
  validateImagePayload,
} from "../src/lib/ai/imageProcessing.js";
import {
  AiImageEditError,
  editCertificateImage,
  mapInferenceError,
  QWEN_IMAGE_EDIT_MODEL,
  QWEN_IMAGE_EDIT_PROVIDER,
} from "../src/lib/ai/qwenImageEdit.js";

test("validateEditPrompt enforces non-empty and length bounds", () => {
  assert.equal(validateEditPrompt("  hi  ").valid, false);
  assert.equal(validateEditPrompt(123).valid, false);
  assert.equal(validateEditPrompt("x".repeat(1001)).valid, false);
  const ok = validateEditPrompt("  Apply a navy blue and gold luxury theme.  ");
  assert.equal(ok.valid, true);
  assert.equal(ok.prompt, "Apply a navy blue and gold luxury theme.");
});

test("validateImagePayload accepts PNG/JPEG and rejects invalid/oversized files", () => {
  assert.equal(validateImagePayload(null).valid, false);
  assert.equal(validateImagePayload({ type: "image/png", size: 0 }).valid, false);
  assert.equal(
    validateImagePayload({ type: "image/gif", size: 1024 }).valid,
    false
  );
  assert.equal(
    validateImagePayload({ type: "image/png", size: MAX_AI_IMAGE_BYTES + 1 }).valid,
    false
  );
  const jpeg = validateImagePayload({ type: "image/jpg", size: 4096 });
  assert.equal(jpeg.valid, true);
  assert.equal(jpeg.mimeType, "image/jpeg");
});

test("computeAspectPreservingSize preserves A4 landscape and portrait ratios", () => {
  const landscape = computeAspectPreservingSize(842, 595, 1408);
  assert.equal(landscape.width, 1408);
  assert.equal(landscape.width % 8, 0);
  assert.equal(landscape.height % 8, 0);
  assert.ok(Math.abs(landscape.width / landscape.height - 842 / 595) < 0.02);

  const portrait = computeAspectPreservingSize(595, 842, 1408);
  assert.equal(portrait.height, 1408);
  assert.equal(portrait.width % 8, 0);
  assert.equal(portrait.height % 8, 0);
  assert.ok(Math.abs(portrait.width / portrait.height - 595 / 842) < 0.02);
});

test("applyAiBackgroundToElements preserves editable placeholders, text, and logos", () => {
  const original = [
    { id: "bg-1", type: "background", x: 0, y: 0, width: 842, height: 595, src: null },
    { id: "txt-name", type: "placeholder", text: "{{full_name}}", x: 100, y: 200, width: 400, height: 50 },
    { id: "txt-course", type: "placeholder", text: "{{course_name}}", x: 100, y: 280, width: 400, height: 40 },
    { id: "img-logo", type: "image", name: "University Seal", x: 650, y: 420, width: 90, height: 90 },
  ];

  const updated = applyAiBackgroundToElements(
    original,
    "data:image/png;base64,AAAA",
    { width: 842, height: 595 },
    "ai-bg-test"
  );

  assert.equal(updated[0].id, "ai-bg-test");
  assert.equal(updated[0].type, "background");
  assert.equal(updated[0].isAiGenerated, true);
  assert.equal(updated[0].src, "data:image/png;base64,AAAA");
  assert.equal(updated.length, 4);
  assert.equal(updated[1].text, "{{full_name}}");
  assert.equal(updated[2].text, "{{course_name}}");
  assert.equal(updated[3].name, "University Seal");
});

test("editCertificateImage calls Gradio Space /infer and returns base64 data URL", async () => {
  let capturedEndpoint = null;
  let capturedArgs = null;
  const mockClient = {
    async predict(endpoint, args) {
      capturedEndpoint = endpoint;
      capturedArgs = args;
      return {
        data: [
          {
            url: "https://example.hf.space/gradio_api/file=output.png",
            mime_type: "image/png",
          },
          42,
        ],
      };
    },
  };

  const mockFetch = async () =>
    new Response(new Uint8Array([137, 80, 78, 71]), {
      status: 200,
      headers: { "content-type": "image/png" },
    });

  const inputBlob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: "image/png" });
  const result = await editCertificateImage({
    imageBlob: inputBlob,
    prompt: "Apply a navy blue and gold luxury theme.",
    provider: "qwen-zerogpu",
    width: 842,
    height: 595,
    hfToken: "hf_test_token_123",
    client: mockClient,
    fetchFn: mockFetch,
  });

  assert.equal(capturedEndpoint, "/infer");
  assert.equal(capturedArgs.prompt, "Apply a navy blue and gold luxury theme.");
  assert.equal(result.provider, QWEN_IMAGE_EDIT_PROVIDER);
  assert.equal(result.model, QWEN_IMAGE_EDIT_MODEL);
  assert.ok(result.imageDataUrl.startsWith("data:image/png;base64,"));
});

test("mapInferenceError maps ZeroGPU quota errors to 429 RATE_LIMITED", () => {
  const mapped = mapInferenceError(
    new Error("You have exceeded your GPU quota on ZeroGPU.")
  );
  assert.equal(mapped.status, 429);
  assert.equal(mapped.code, "RATE_LIMITED");
  assert.ok(mapped instanceof AiImageEditError);
});

test("editCertificateImage uses Gemini Live Designer by default and preserves placeholders", async () => {
  const calledUrls = [];
  const mockFetch = async (url) => {
    calledUrls.push(String(url));
    return new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    canvasBackground: "#0F172A",
                    summary: "Applied navy and gold luxury certificate theme.",
                    elements: [
                      {
                        id: "gold-border",
                        name: "Gold Outer Border",
                        type: "shape",
                        shapeKind: "rect",
                        x: 24,
                        y: 24,
                        width: 794,
                        height: 547,
                        backgroundColor: "transparent",
                        borderWidth: 3,
                        borderColor: "#D4AF37",
                      },
                      {
                        id: "name-1",
                        type: "placeholder",
                        text: "{{full_name}}",
                        x: 150,
                        y: 240,
                        width: 542,
                        height: 60,
                        color: "#FDE68A",
                        fontSize: 36,
                      },
                    ],
                  }),
                },
              ],
            },
          },
        ],
      }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  };

  const originalElements = [
    { id: "name-1", type: "placeholder", text: "{{full_name}}", x: 150, y: 240, width: 542, height: 60 },
    { id: "seal-1", type: "image", name: "Seal", x: 640, y: 420, width: 90, height: 90, src: "data:image/png;base64,SEAL" },
  ];

  const inputBlob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: "image/png" });
  const result = await editCertificateImage({
    imageBlob: inputBlob,
    prompt: "Apply a navy blue and gold luxury theme.",
    width: 842,
    height: 595,
    elements: originalElements,
    geminiApiKey: "test-gemini-key",
    fetchFn: mockFetch,
  });

  assert.equal(calledUrls.length, 1);
  assert.ok(calledUrls[0].includes("gemini-3.5-flash-lite:generateContent"));
  assert.equal(result.provider, "gemini-live");
  assert.equal(result.kind, "structured");
  assert.equal(result.canvasBackground, "#0F172A");
  assert.equal(result.elements.length, 3); // gold-border + name-1 + preserved seal-1
  assert.equal(result.elements.find((e) => e.id === "seal-1")?.src, "data:image/png;base64,SEAL");
});

test("mergeAiCertificateDesign preserves placeholder tokens even if AI alters text", () => {
  const originals = [
    { id: "ph-1", type: "placeholder", text: "{{full_name}}", x: 100, y: 200, width: 400, height: 50 },
  ];
  const merged = mergeAiCertificateDesign(
    originals,
    {
      canvasBackground: "#FBF8F1",
      elements: [
        { id: "ph-1", type: "placeholder", text: "John Doe", color: "#1E293B" },
      ],
    },
    { width: 842, height: 595 }
  );
  assert.equal(merged.canvasBackground, "#FBF8F1");
  assert.equal(merged.elements[0].text, "{{full_name}}");
  assert.equal(merged.elements[0].color, "#1E293B");
});
