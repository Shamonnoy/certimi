export const MAX_AI_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MIN_PROMPT_LENGTH = 3;
export const MAX_PROMPT_LENGTH = 1000;
export const ALLOWED_AI_IMAGE_TYPES = ["image/png", "image/jpeg", "image/jpg"];

export const AI_PROMPT_SUGGESTIONS = [
  "Make this certificate look premium and professional.",
  "Apply a navy blue and gold luxury theme.",
  "Create an elegant university certificate design.",
  "Add sophisticated ornamental borders.",
  "Change the background to a subtle ivory paper texture.",
  "Improve the overall visual hierarchy and spacing.",
];

/**
 * Validate natural-language editing prompt.
 * @param {unknown} prompt
 * @returns {{ valid: boolean, prompt: string, error?: string }}
 */
export function validateEditPrompt(prompt) {
  if (typeof prompt !== "string") {
    return { valid: false, prompt: "", error: "Editing prompt must be text." };
  }
  const trimmed = prompt.trim();
  if (trimmed.length < MIN_PROMPT_LENGTH) {
    return {
      valid: false,
      prompt: trimmed,
      error: `Please enter an editing instruction of at least ${MIN_PROMPT_LENGTH} characters.`,
    };
  }
  if (trimmed.length > MAX_PROMPT_LENGTH) {
    return {
      valid: false,
      prompt: trimmed,
      error: `Prompt is too long (${trimmed.length}/${MAX_PROMPT_LENGTH} characters).`,
    };
  }
  return { valid: true, prompt: trimmed };
}

/**
 * Validate an image file/blob for AI editing (PNG/JPEG, non-empty, <= 10 MB).
 * @param {{ type?: string, size?: number }} fileLike
 * @returns {{ valid: boolean, mimeType: string, error?: string }}
 */
export function validateImagePayload(fileLike) {
  if (!fileLike || typeof fileLike !== "object") {
    return { valid: false, mimeType: "", error: "No image was provided." };
  }

  const size = Number(fileLike.size ?? 0);
  if (!Number.isFinite(size) || size <= 0) {
    return { valid: false, mimeType: "", error: "The provided image is empty." };
  }
  if (size > MAX_AI_IMAGE_BYTES) {
    const mb = (size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      mimeType: "",
      error: `Image is too large (${mb} MB). Maximum supported size is 10 MB.`,
    };
  }

  const rawType = String(fileLike.type || "").toLowerCase().trim();
  if (!ALLOWED_AI_IMAGE_TYPES.includes(rawType)) {
    return {
      valid: false,
      mimeType: rawType,
      error: "Unsupported image format. Please use PNG or JPEG.",
    };
  }

  return {
    valid: true,
    mimeType: rawType === "image/jpg" ? "image/jpeg" : rawType,
  };
}

/**
 * Compute high-resolution target dimensions preserving the source aspect ratio,
 * rounded to multiples of 8 for diffusion model compatibility.
 * Supports A4 landscape, A4 portrait, and arbitrary aspect ratios.
 * @param {number} width
 * @param {number} height
 * @param {number} [maxSide=1408]
 * @returns {{ width: number, height: number }}
 */
export function computeAspectPreservingSize(width, height, maxSide = 1408) {
  const safeW = Number(width) > 0 ? Number(width) : 842;
  const safeH = Number(height) > 0 ? Number(height) : 595;
  const safeMax = Math.max(256, Math.min(2048, Number(maxSide) || 1408));

  const scale = safeW >= safeH ? safeMax / safeW : safeMax / safeH;
  const roundTo8 = (n) => Math.max(256, Math.round((n * scale) / 8) * 8);

  return {
    width: roundTo8(safeW),
    height: roundTo8(safeH),
  };
}

/**
 * Resize and encode a browser Image/Blob/DataURL into a high-res PNG or JPEG Blob
 * without distorting the aspect ratio.
 * @param {string|Blob} source
 * @param {{ targetWidth?: number, targetHeight?: number, maxSide?: number, mimeType?: string, quality?: number }} [options]
 * @returns {Promise<{ blob: Blob, dataUrl: string, width: number, height: number }>}
 */
export async function prepareImageBlobForAi(source, options = {}) {
  const {
    targetWidth,
    targetHeight,
    maxSide = 1408,
    mimeType = "image/png",
    quality = 0.92,
  } = options;

  const objectUrl =
    source instanceof Blob ? URL.createObjectURL(source) : String(source);

  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Failed to decode image for AI processing."));
      el.src = objectUrl;
    });

    const baseW = targetWidth || img.naturalWidth || 842;
    const baseH = targetHeight || img.naturalHeight || 595;
    const dims = computeAspectPreservingSize(baseW, baseH, maxSide);

    const canvas = document.createElement("canvas");
    canvas.width = dims.width;
    canvas.height = dims.height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context is unavailable.");
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, dims.width, dims.height);

    // Draw preserving aspect ratio (cover if target dimensions match, contain if reference upload differs)
    const srcW = img.naturalWidth || dims.width;
    const srcH = img.naturalHeight || dims.height;
    const scale = Math.min(dims.width / srcW, dims.height / srcH);
    const drawW = srcW * scale;
    const drawH = srcH * scale;
    const offsetX = (dims.width - drawW) / 2;
    const offsetY = (dims.height - drawH) / 2;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

    const outputMime = mimeType === "image/jpeg" ? "image/jpeg" : "image/png";
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Failed to encode image."))),
        outputMime,
        quality
      );
    });

    const dataUrl = canvas.toDataURL(outputMime, quality);
    return { blob, dataUrl, width: dims.width, height: dims.height };
  } finally {
    if (source instanceof Blob) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

/**
 * Apply an AI-generated background design layer non-destructively to certificate elements.
 * Preserves all text, placeholder, logo, seal, signature, and foreground elements.
 * @param {Array<object>} elements
 * @param {string} imageDataUrl
 * @param {{ width: number, height: number }} canvasDimensions
 * @param {string} [layerId]
 * @returns {Array<object>}
 */
export function applyAiBackgroundToElements(
  elements,
  imageDataUrl,
  canvasDimensions,
  layerId = `ai-bg-${Date.now().toString(36)}`
) {
  const safeElements = Array.isArray(elements) ? elements : [];
  const width = Number(canvasDimensions?.width) || 842;
  const height = Number(canvasDimensions?.height) || 595;

  const aiBackgroundElement = {
    id: layerId,
    name: "AI Generated Design",
    type: "background",
    componentKey: "background",
    shapeKind: null,
    groupId: null,
    x: 0,
    y: 0,
    width,
    height,
    rotation: 0,
    locked: false,
    visible: true,
    aspectLocked: false,
    opacity: 100,
    text: "",
    fontFamily: "var(--font-poppins), system-ui, sans-serif",
    fontSize: 16,
    fontWeight: "400",
    fontStyle: "normal",
    textDecoration: "none",
    textAlign: "center",
    lineHeight: 1.35,
    letterSpacing: 0,
    textTransform: "none",
    textOutlineWidth: 0,
    textOutlineColor: "#FFFFFF",
    color: "#111827",
    backgroundColor: "#FFFFFF",
    borderWidth: 0,
    borderColor: "#E5E7EB",
    borderStyle: "solid",
    borderRadius: 0,
    shadow: "none",
    src: imageDataUrl,
    objectFit: "cover",
    cropX: 50,
    cropY: 50,
    cropZoom: 100,
    isAiGenerated: true,
  };

  // Keep all foreground elements (placeholders, text, logos/seals/signatures, shapes) intact.
  // Replace only previous AI-generated background or hide/replace full-bleed background layers
  // so the new AI design sits cleanly at the bottom of the layer stack.
  const remaining = safeElements.filter(
    (el) => !(el.type === "background" && (el.isAiGenerated || (el.x <= 4 && el.y <= 4 && el.width >= width - 8 && el.height >= height - 8)))
  );

  return [aiBackgroundElement, ...remaining];
}

/**
 * Strip heavy base64 data URLs from elements before sending layout metadata to Gemini.
 * @param {Array<object>} elements
 * @returns {Array<object>}
 */
export function sanitizeElementsForAiContext(elements) {
  const list = Array.isArray(elements) ? elements : [];
  return list.map((el) => ({
    id: el.id,
    name: el.name,
    type: el.type,
    componentKey: el.componentKey || null,
    shapeKind: el.shapeKind || null,
    x: Math.round(Number(el.x) || 0),
    y: Math.round(Number(el.y) || 0),
    width: Math.round(Number(el.width) || 100),
    height: Math.round(Number(el.height) || 40),
    rotation: Number(el.rotation) || 0,
    visible: el.visible !== false,
    opacity: el.opacity ?? 100,
    text: typeof el.text === "string" ? el.text : "",
    fontFamily: el.fontFamily || "Georgia, Cambria, 'Times New Roman', serif",
    fontSize: Number(el.fontSize) || 16,
    fontWeight: String(el.fontWeight || "400"),
    fontStyle: el.fontStyle || "normal",
    textAlign: el.textAlign || "center",
    letterSpacing: Number(el.letterSpacing) || 0,
    textTransform: el.textTransform || "none",
    color: el.color || "#111827",
    backgroundColor: el.backgroundColor || "transparent",
    borderWidth: Number(el.borderWidth) || 0,
    borderColor: el.borderColor || "#E5E7EB",
    borderStyle: el.borderStyle || "solid",
    borderRadius: Number(el.borderRadius) || 0,
  }));
}

/**
 * Merge AI-generated structured certificate design back into CerTimi's elements,
 * guaranteeing that all original image assets (logos, seals, signatures) and
 * dynamic placeholders ({{full_name}}, etc.) remain intact and editable.
 * @param {Array<object>} originalElements
 * @param {{ canvasBackground?: string, elements?: Array<object> }} aiDesign
 * @param {{ width: number, height: number }} canvasDimensions
 * @returns {{ canvasBackground: string, elements: Array<object> }}
 */
export function mergeAiCertificateDesign(
  originalElements,
  aiDesign,
  canvasDimensions
) {
  const originals = Array.isArray(originalElements) ? originalElements : [];
  const origById = new Map(originals.map((el) => [el.id, el]));
  const width = Number(canvasDimensions?.width) || 842;
  const height = Number(canvasDimensions?.height) || 595;

  const nextBg =
    typeof aiDesign?.canvasBackground === "string" &&
    /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(
      aiDesign.canvasBackground.trim()
    )
      ? aiDesign.canvasBackground.trim()
      : "#FFFFFF";

  const rawAiElements = Array.isArray(aiDesign?.elements)
    ? aiDesign.elements
    : [];

  const normalized = rawAiElements
    .filter((el) => el && typeof el === "object")
    .map((el, idx) => {
      const prev = el.id ? origById.get(el.id) : null;
      const type = ["background", "shape", "text", "placeholder", "image"].includes(
        el.type
      )
        ? el.type
        : prev?.type || "shape";

      return {
        ...(prev ? structuredClone(prev) : {}),
        id:
          typeof el.id === "string" && el.id.trim()
            ? el.id.trim()
            : `ai-el-${idx}-${Date.now().toString(36)}`,
        name:
          typeof el.name === "string" && el.name.trim()
            ? el.name.trim()
            : prev?.name || `AI ${type}`,
        type,
        componentKey: el.componentKey ?? prev?.componentKey ?? null,
        shapeKind: el.shapeKind ?? prev?.shapeKind ?? (type === "shape" ? "rect" : null),
        groupId: prev?.groupId ?? null,
        x: Math.max(-20, Math.min(width - 10, Math.round(Number(el.x ?? prev?.x ?? 0)))),
        y: Math.max(-20, Math.min(height - 10, Math.round(Number(el.y ?? prev?.y ?? 0)))),
        width: Math.max(8, Math.min(width + 40, Math.round(Number(el.width ?? prev?.width ?? 120)))),
        height: Math.max(2, Math.min(height + 40, Math.round(Number(el.height ?? prev?.height ?? 40)))),
        rotation: Number(el.rotation ?? prev?.rotation ?? 0) || 0,
        locked: Boolean(prev?.locked ?? false),
        visible: el.visible !== false,
        aspectLocked: Boolean(prev?.aspectLocked ?? false),
        opacity: Math.max(5, Math.min(100, Number(el.opacity ?? prev?.opacity ?? 100))),
        text:
          typeof prev?.text === "string" && /\{\{[^}]+\}\}/.test(prev.text)
            ? prev.text
            : typeof el.text === "string"
              ? el.text
              : prev?.text || "",
        fontFamily: el.fontFamily || prev?.fontFamily || "Georgia, Cambria, 'Times New Roman', serif",
        fontSize: Math.max(8, Math.min(96, Number(el.fontSize ?? prev?.fontSize ?? 16))),
        fontWeight: String(el.fontWeight ?? prev?.fontWeight ?? "400"),
        fontStyle: el.fontStyle || prev?.fontStyle || "normal",
        textDecoration: prev?.textDecoration || "none",
        textAlign: el.textAlign || prev?.textAlign || "center",
        lineHeight: prev?.lineHeight ?? 1.35,
        letterSpacing: Number(el.letterSpacing ?? prev?.letterSpacing ?? 0) || 0,
        textTransform: el.textTransform || prev?.textTransform || "none",
        textOutlineWidth: prev?.textOutlineWidth ?? 0,
        textOutlineColor: prev?.textOutlineColor || "#FFFFFF",
        color: el.color || prev?.color || "#111827",
        backgroundColor: el.backgroundColor ?? prev?.backgroundColor ?? "transparent",
        borderWidth: Math.max(0, Math.min(32, Number(el.borderWidth ?? prev?.borderWidth ?? 0))),
        borderColor: el.borderColor || prev?.borderColor || "#E5E7EB",
        borderStyle: el.borderStyle || prev?.borderStyle || "solid",
        borderRadius: Math.max(0, Math.min(999, Number(el.borderRadius ?? prev?.borderRadius ?? 0))),
        shadow: prev?.shadow || "none",
        src: prev?.src ?? null,
        objectFit: prev?.objectFit || "contain",
        cropX: prev?.cropX ?? 50,
        cropY: prev?.cropY ?? 50,
        cropZoom: prev?.cropZoom ?? 100,
      };
    });

  // Ensure any original placeholder or image element missing from AI output is preserved
  const returnedIds = new Set(normalized.map((el) => el.id));
  for (const orig of originals) {
    const isEssential =
      orig.type === "placeholder" ||
      orig.type === "image" ||
      (typeof orig.text === "string" && /\{\{[^}]+\}\}/.test(orig.text));
    if (isEssential && !returnedIds.has(orig.id)) {
      normalized.push(structuredClone(orig));
    }
  }

  return {
    canvasBackground: nextBg,
    elements: normalized.length > 0 ? normalized : structuredClone(originals),
  };
}
