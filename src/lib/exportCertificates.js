import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import JSZip from "jszip";
import { evaluateMapping } from "./mapping/mappingEngine";

export function sanitizeFilenamePart(value) {
  if (!value) return "";
  return String(value)
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
}

export function buildCertificateFilename({
  record,
  index,
  columnMappings = {},
  headers = [],
  activeIdColumn = null,
  extension = "pdf",
  usedNames = new Set(),
}) {
  let namePart = "";
  let idPart = "";

  if (record) {
    if (columnMappings.full_name) {
      namePart = sanitizeFilenamePart(
        evaluateMapping(columnMappings.full_name, record, headers).value
      );
    }
    if (columnMappings.certificate_id) {
      idPart = sanitizeFilenamePart(
        evaluateMapping(columnMappings.certificate_id, record, headers).value
      );
    } else if (activeIdColumn && record[activeIdColumn]) {
      idPart = sanitizeFilenamePart(record[activeIdColumn]);
    }
  }

  let base = "";
  if (idPart && namePart) {
    base = `${idPart}_${namePart}`;
  } else if (namePart) {
    base = namePart;
  } else if (idPart) {
    base = idPart;
  } else {
    base = `certificate_${index + 1}`;
  }

  let candidate = `${base}.${extension}`;
  let counter = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    candidate = `${base}-${counter}.${extension}`;
    counter += 1;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

async function waitForNodeImages(node, timeoutMs = 3000) {
  const images = Array.from(node.querySelectorAll("img")).filter((img) =>
    Boolean(img.getAttribute("src"))
  );
  if (images.length === 0) return;

  const waitSingleImage = (img) =>
    new Promise((resolve) => {
      const finalize = () => {
        if (typeof img.decode === "function" && img.naturalWidth > 0) {
          img.decode().catch(() => {}).finally(resolve);
        } else {
          resolve();
        }
      };

      if (img.complete) {
        finalize();
        return;
      }

      const onDone = () => {
        img.removeEventListener("load", onDone);
        img.removeEventListener("error", onDone);
        finalize();
      };

      img.addEventListener("load", onDone, { once: true });
      img.addEventListener("error", onDone, { once: true });
    });

  let timerId = null;
  const timeoutPromise = new Promise((resolve) => {
    timerId = window.setTimeout(resolve, timeoutMs);
  });

  await Promise.race([Promise.all(images.map(waitSingleImage)), timeoutPromise]);
  if (timerId !== null) {
    window.clearTimeout(timerId);
  }
}

export async function renderElementToPngDataUrl(
  node,
  { width, height, backgroundColor = "#FFFFFF" }
) {
  if (!node) {
    throw new Error("Certificate export surface is not ready.");
  }

  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }

  await waitForNodeImages(node);

  return toPng(node, {
    width,
    height,
    pixelRatio: 2,
    backgroundColor: backgroundColor || "#FFFFFF",
    cacheBust: false,
    skipAutoScale: true,
  });
}

export function dataUrlToBlob(dataUrl) {
  const parts = dataUrl.split(",");
  const mimeMatch = /data:([^;]+);/.exec(parts[0]);
  const mime = mimeMatch ? mimeMatch[1] : "image/png";
  const byteString = atob(parts[1]);
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i += 1) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: mime });
}

export function pngDataUrlToPdfBlob(dataUrl, width, height) {
  const orientation = width >= height ? "landscape" : "portrait";
  const pdf = new jsPDF({
    orientation,
    unit: "px",
    format: [width, height],
    hotfixes: ["px_scaling"],
  });

  pdf.addImage(dataUrl, "PNG", 0, 0, width, height, undefined, "FAST");
  return pdf.output("blob");
}

export function createZipArchive() {
  return new JSZip();
}

export async function createZipFromEntries(entries = []) {
  const zip = new JSZip();
  for (const entry of entries) {
    zip.file(entry.filename, entry.blob);
  }
  return zip.generateAsync({ type: "blob" });
}

export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function waitForNextPaint() {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve());
    });
  });
}
