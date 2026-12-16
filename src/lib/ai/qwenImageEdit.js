import { Client, handle_file } from "@gradio/client";
import {
  computeAspectPreservingSize,
  mergeAiCertificateDesign,
  sanitizeElementsForAiContext,
  validateEditPrompt,
  validateImagePayload,
} from "./imageProcessing";

export const QWEN_IMAGE_EDIT_MODEL = "Qwen/Qwen-Image-Edit";
export const QWEN_IMAGE_EDIT_PROVIDER = "hf-spaces-zerogpu";
export const GEMINI_LIVE_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_IMAGE_MODEL = "gemini-2.5-flash-image";
const DEFAULT_TIMEOUT_MS = 120_000;

export class AiImageEditError extends Error {
  constructor(message, status = 500, code = "AI_EDIT_ERROR") {
    super(message);
    this.name = "AiImageEditError";
    this.status = status;
    this.code = code;
  }
}

/**
 * Map provider errors into safe, user-facing HTTP errors
 * without leaking tokens or sensitive payload details.
 * @param {unknown} err
 * @returns {AiImageEditError}
 */
export function mapInferenceError(err) {
  if (err instanceof AiImageEditError) {
    return err;
  }

  const name = err instanceof Error ? err.name : "";
  const message =
    err instanceof Error
      ? err.message
      : typeof err === "object" && err !== null
        ? String(err.message || err.title || err.original_msg || "Unknown error")
        : String(err || "Unknown error");
  const lower = message.toLowerCase();

  if (
    name === "TimeoutError" ||
    name === "AbortError" ||
    lower.includes("timed out") ||
    lower.includes("aborted")
  ) {
    return new AiImageEditError(
      "The AI design request timed out. Please try again.",
      504,
      "TIMEOUT"
    );
  }

  if (
    lower.includes("exceeded your current quota") ||
    lower.includes("zerogpu") ||
    lower.includes("gpu quota") ||
    lower.includes("exceeded your gpu") ||
    lower.includes("rate limit") ||
    lower.includes("too many requests") ||
    lower.includes("429")
  ) {
    return new AiImageEditError(
      "AI provider quota or rate limit reached. Try Gemini Live Designer (free tier) or wait a moment.",
      429,
      "RATE_LIMITED"
    );
  }

  if (
    lower.includes("unauthorized") ||
    lower.includes("api key not valid") ||
    lower.includes("invalid token") ||
    lower.includes("401") ||
    lower.includes("403")
  ) {
    return new AiImageEditError(
      "API authentication failed. Verify your server-side API key in .env.local.",
      502,
      "AUTH_FAILED"
    );
  }

  if (
    lower.includes("sleeping") ||
    lower.includes("building") ||
    lower.includes("runtime error") ||
    lower.includes("unavailable") ||
    lower.includes("503")
  ) {
    return new AiImageEditError(
      "The AI design service is currently busy or waking up. Please try again in a moment.",
      503,
      "PROVIDER_UNAVAILABLE"
    );
  }

  return new AiImageEditError(
    "Failed to generate AI certificate design. Please try again.",
    502,
    "UPSTREAM_ERROR"
  );
}

/**
 * Use Google Gemini (gemini-3.5-flash-lite) as a live certificate design assistant:
 * inspects the current certificate image + structured layers + user instruction,
 * and returns fully editable CerTimi elements & canvasBackground.
 */
async function editWithGeminiLiveDesigner({
  imageBlob,
  prompt,
  width,
  height,
  canvasBackground = "#FFFFFF",
  elements = [],
  isReferenceUpload = false,
  geminiApiKey,
  fetchFn,
  timeoutMs,
}) {
  if (!geminiApiKey) {
    throw new AiImageEditError(
      "Server is missing GEMINI_API_KEY. Configure GEMINI_API_KEY in .env.local.",
      503,
      "MISSING_TOKEN"
    );
  }

  const canvasW = Number(width) || 842;
  const canvasH = Number(height) || 595;
  const base64Input = Buffer.from(await imageBlob.arrayBuffer()).toString("base64");
  const inputMime = imageBlob.type || "image/png";
  const compactElements = sanitizeElementsForAiContext(elements);

  const referenceGuidance = isReferenceUpload
    ? `IMPORTANT: The attached image is a REFERENCE CERTIFICATE DESIGN uploaded by the user.
Analyze its visual structure, color palette, background tone, border style (double/triple frames, corner ornaments, header/footer bands, accent bars), and typography hierarchy.
REDESIGN the CerTimi certificate elements so the result visually matches the reference image's style and layout while applying the user's instruction: "${prompt}".`
    : `IMPORTANT: Make a bold, unmistakable visual redesign matching the user's instruction: "${prompt}". Do NOT just return the same default layout with minor color tweaks — transform the background tone, add layered ornamental borders/frames/corner accents/dividers ("shape" elements), and upgrade typography hierarchy and spacing.`;

  const systemInstruction = `You are CerTimi's expert AI certificate designer.
You will receive:
1. An image (${isReferenceUpload ? "a reference certificate design to recreate/adapt" : "the current certificate"}).
2. The current canvas dimensions (${canvasW}x${canvasH}), canvasBackground ("${canvasBackground}"), and structured elements JSON.
3. The user's design editing instruction.

Your job is to redesign the certificate in structured JSON so EVERY element remains 100% editable by the user in CerTimi.

${referenceGuidance}

RULES:
- Preserve all existing "placeholder" elements and {{...}} tokens ({{full_name}}, {{course_name}}, {{organization}}, {{date}}, {{certificate_id}}, etc.) with their exact "id" and "text", repositioning and restyling them to fit the new design cleanly.
- Preserve all existing "image" elements (logos, seals, signatures) with their exact "id".
- Add rich decorative "shape" elements (outer frame, inner ornamental border, corner accents, header/footer accent bars, horizontal/vertical dividers, seal rings) so the certificate looks genuinely redesigned and publication-ready.
- CRITICAL: If there is a "background" element (such as an inner border), keep its "backgroundColor" as "transparent" or a subtle tint that complements "canvasBackground" — NEVER cover the canvas with an opaque #FFFFFF box unless the design itself is white.
- Ensure strong contrast and legibility (e.g. gold/cream text on navy backgrounds; deep navy/charcoal text on ivory/parchment backgrounds).
- Keep all elements inside 0..${canvasW} width and 0..${canvasH} height.
- Allowed fontFamily values:
  - "Georgia, Cambria, 'Times New Roman', serif"
  - "'Palatino Linotype', 'Book Antiqua', Palatino, serif"
  - "var(--font-poppins), system-ui, sans-serif"
  - "var(--font-geist-mono), ui-monospace, monospace"
- Allowed shapeKind values for type "shape": "rect", "rounded", "circle", "ellipse", "line", "h_divider", "v_divider".
- Return ONLY valid JSON with this exact schema:
{
  "canvasBackground": "#HEXCOLOR",
  "summary": "1-sentence description of the design changes",
  "elements": [ ...ordered bottom-to-top, backgrounds and shapes first, text/placeholders/images on top... ]
}`;

  const endpointUrl = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_LIVE_MODEL}:generateContent?key=${encodeURIComponent(geminiApiKey)}`;
  const requestBody = JSON.stringify({
    contents: [
      {
        parts: [
          {
            text: `${systemInstruction}\n\nCURRENT ELEMENTS JSON:\n${JSON.stringify(
              compactElements
            )}\n\nUSER INSTRUCTION: "${prompt}"`,
          },
          {
            inlineData: {
              mimeType: inputMime,
              data: base64Input,
            },
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.7,
      maxOutputTokens: 8192,
    },
  });

  let res;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      res = await fetchFn(endpointUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: requestBody,
        signal: AbortSignal.timeout(timeoutMs),
      });
      break;
    } catch (fetchErr) {
      if (attempt === 1) throw fetchErr;
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Gemini API returned status ${res.status}`;
    console.error("[AI Edit] Gemini API error:", res.status, data?.error?.status || "", msg);
    if (res.status === 400) {
      throw new AiImageEditError(`Gemini rejected the request: ${msg}`, 400, "INVALID_INPUT");
    }
    throw mapInferenceError(new Error(msg));
  }

  const rawText = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p?.text || "")
    .join("")
    .trim();

  if (!rawText) {
    throw new AiImageEditError(
      "Gemini did not return a design specification.",
      502,
      "EMPTY_RESPONSE"
    );
  }

  const cleanedJson = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed;
  try {
    parsed = JSON.parse(cleanedJson);
  } catch {
    console.error("[AI Edit] Malformed JSON from Gemini:", cleanedJson.slice(0, 300));
    throw new AiImageEditError(
      "Gemini returned an incomplete design response. Please try again.",
      502,
      "PROVIDER_OUTPUT_ERROR"
    );
  }

  const merged = mergeAiCertificateDesign(elements, parsed, {
    width: canvasW,
    height: canvasH,
  });

  return {
    kind: "structured",
    canvasBackground: merged.canvasBackground,
    elements: merged.elements,
    summary:
      typeof parsed?.summary === "string" && parsed.summary.trim()
        ? parsed.summary.trim()
        : "Updated certificate theme, borders, and typography.",
    model: GEMINI_LIVE_MODEL,
    provider: "gemini-live",
    width: canvasW,
    height: canvasH,
  };
}

/**
 * True pixel image-to-image editing via Google AI Studio (requires Gemini image-output quota/billing).
 */
async function editWithGeminiImage({
  imageBlob,
  prompt,
  targetSize,
  geminiApiKey,
  fetchFn,
  timeoutMs,
}) {
  if (!geminiApiKey) {
    throw new AiImageEditError(
      "Server is missing GEMINI_API_KEY. Configure GEMINI_API_KEY in .env.local.",
      503,
      "MISSING_TOKEN"
    );
  }

  const base64Input = Buffer.from(await imageBlob.arrayBuffer()).toString("base64");
  const inputMime = imageBlob.type || "image/png";

  const res = await fetchFn(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_IMAGE_MODEL}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `${prompt}. Preserve clean readability for certificate foreground text and placeholders.`,
              },
              {
                inlineData: {
                  mimeType: inputMime,
                  data: base64Input,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
        },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    }
  );

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Gemini API returned status ${res.status}`;
    console.error("[AI Edit] Gemini API error:", res.status, data?.error?.status || "", msg);
    if (res.status === 400) {
      throw new AiImageEditError(`Gemini rejected the request: ${msg}`, 400, "INVALID_INPUT");
    }
    throw mapInferenceError(new Error(msg));
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const imagePart = parts.find((p) => p?.inlineData?.data);
  if (!imagePart) {
    throw new AiImageEditError(
      "Gemini did not return an edited image.",
      502,
      "EMPTY_RESPONSE"
    );
  }

  const outMime = imagePart.inlineData.mimeType || "image/png";
  return {
    kind: "image",
    imageDataUrl: `data:${outMime};base64,${imagePart.inlineData.data}`,
    mimeType: outMime,
    model: GEMINI_IMAGE_MODEL,
    provider: "gemini-image",
    width: targetSize.width,
    height: targetSize.height,
  };
}

/**
 * Execute certificate AI design/editing.
 * Defaults to "gemini-live" (Google Gemini 3.5 Flash Lite live editable certificate designer).
 */
export async function editCertificateImage({
  imageBlob,
  prompt,
  width,
  height,
  canvasBackground = "#FFFFFF",
  elements = [],
  isReferenceUpload = false,
  provider = "gemini-live",
  hfToken = process.env.HF_TOKEN,
  geminiApiKey = process.env.GEMINI_API_KEY,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  client,
  fetchFn = fetch,
}) {
  const promptCheck = validateEditPrompt(prompt);
  if (!promptCheck.valid) {
    throw new AiImageEditError(promptCheck.error, 400, "INVALID_PROMPT");
  }

  const imageCheck = validateImagePayload(imageBlob);
  if (!imageCheck.valid) {
    throw new AiImageEditError(imageCheck.error, 400, "INVALID_IMAGE");
  }

  const targetSize = computeAspectPreservingSize(width, height, 1408);
  const cleanHfToken = hfToken ? String(hfToken).trim() : "";
  const cleanGeminiKey = geminiApiKey ? String(geminiApiKey).trim() : "";

  try {
    if (provider === "gemini-live") {
      return await editWithGeminiLiveDesigner({
        imageBlob,
        prompt: promptCheck.prompt,
        width,
        height,
        canvasBackground,
        elements,
        isReferenceUpload,
        geminiApiKey: cleanGeminiKey,
        fetchFn,
        timeoutMs,
      });
    }

    if (provider === "gemini-image") {
      return await editWithGeminiImage({
        imageBlob,
        prompt: promptCheck.prompt,
        targetSize,
        geminiApiKey: cleanGeminiKey,
        fetchFn,
        timeoutMs,
      });
    }

    const runPrediction = async () => {
      const gradioClient =
        client ||
        (await Client.connect(
          QWEN_IMAGE_EDIT_MODEL,
          cleanHfToken ? { token: cleanHfToken } : undefined
        ));

      return gradioClient.predict("/infer", {
        image: client ? imageBlob : handle_file(imageBlob),
        prompt: promptCheck.prompt,
        seed: 0,
        randomize_seed: true,
        true_guidance_scale: 4,
        num_inference_steps: 28,
        rewrite_prompt: true,
      });
    };

    let timeoutId;
    const prediction = await Promise.race([
      runPrediction(),
      new Promise((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error("Request timed out waiting for ZeroGPU Space.")),
          timeoutMs
        );
      }),
    ]).finally(() => {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    });

    const firstOutput = Array.isArray(prediction?.data)
      ? prediction.data[0]
      : null;
    const outputUrl =
      typeof firstOutput === "string" ? firstOutput : firstOutput?.url;

    if (!outputUrl) {
      throw new AiImageEditError(
        "The Qwen/Qwen-Image-Edit Space did not return an image.",
        502,
        "EMPTY_RESPONSE"
      );
    }

    let mimeType = firstOutput?.mime_type || "image/png";
    let base64 = "";

    if (outputUrl.startsWith("data:")) {
      const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(outputUrl);
      if (!match) {
        throw new AiImageEditError(
          "Unexpected data URL returned by Space.",
          502,
          "PROVIDER_OUTPUT_ERROR"
        );
      }
      mimeType = match[1];
      base64 = match[2];
    } else {
      const res = await fetchFn(outputUrl, {
        headers: cleanHfToken
          ? { Authorization: `Bearer ${cleanHfToken}` }
          : undefined,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) {
        throw new AiImageEditError(
          `Failed to download generated image from Space (${res.status}).`,
          502,
          "PROVIDER_OUTPUT_ERROR"
        );
      }
      const resType = res.headers.get("content-type");
      if (resType && resType.startsWith("image/")) {
        mimeType = resType.split(";")[0].trim();
      }
      const arrayBuffer = await res.arrayBuffer();
      if (!arrayBuffer || arrayBuffer.byteLength === 0) {
        throw new AiImageEditError(
          "Space returned an empty image.",
          502,
          "EMPTY_IMAGE"
        );
      }
      base64 = Buffer.from(arrayBuffer).toString("base64");
    }

    return {
      kind: "image",
      imageDataUrl: `data:${mimeType};base64,${base64}`,
      mimeType,
      model: QWEN_IMAGE_EDIT_MODEL,
      provider: QWEN_IMAGE_EDIT_PROVIDER,
      width: targetSize.width,
      height: targetSize.height,
    };
  } catch (err) {
    const safeMsg = String(err?.message || err || "").replace(/key=[^&\s]+/gi, "key=REDACTED");
    const causeMsg = err?.cause ? String(err.cause?.code || err.cause?.message || err.cause) : "";
    console.error("[AI Edit] Request failed:", safeMsg, causeMsg ? `(${causeMsg})` : "");
    throw mapInferenceError(err);
  }
}
