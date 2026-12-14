"use client";
/* eslint-disable @next/next/no-img-element */

import {
  CANVAS_DIMENSIONS,
  CERTIFICATE_TEMPLATES,
} from "@/lib/mockData";
import { resolveCertificateText } from "@/lib/mapping/participantPreview";

export function formatElementText(
  text,
  replacePlaceholders = false,
  activeRecord = null,
  columnMappings = {},
  headers = []
) {
  return resolveCertificateText(
    text,
    activeRecord,
    columnMappings,
    headers,
    replacePlaceholders
  );
}

const SHADOW_MAP = {
  none: "none",
  sm: "0 1px 3px rgba(15, 23, 42, 0.08)",
  md: "0 4px 10px rgba(15, 23, 42, 0.12)",
  lg: "0 10px 24px rgba(15, 23, 42, 0.16)",
};

export function CertificateElementContent({
  element,
  replacePlaceholders = false,
  showPlaceholderBadge = false,
  hideValidationBadges = false,
  activeRecord = null,
  columnMappings = {},
  headers = [],
  onClickUnresolved,
}) {
  const resolved = formatElementText(
    element.text,
    replacePlaceholders,
    activeRecord,
    columnMappings,
    headers
  );
  const displayText = resolved.text;

  const commonStyle = {
    fontFamily: element.fontFamily,
    fontSize: `${element.fontSize}px`,
    fontWeight: element.fontWeight,
    fontStyle: element.fontStyle || "normal",
    textDecoration: element.textDecoration || "none",
    textAlign: element.textAlign,
    lineHeight: element.lineHeight ?? 1.35,
    letterSpacing: element.letterSpacing ? `${element.letterSpacing}px` : undefined,
    textTransform: element.textTransform || "none",
    color: element.color,
    backgroundColor: element.backgroundColor,
    borderWidth: element.borderWidth ? `${element.borderWidth}px` : undefined,
    borderColor: element.borderWidth ? element.borderColor : undefined,
    borderStyle: element.borderWidth ? element.borderStyle || "solid" : undefined,
    borderRadius: element.borderRadius ? `${element.borderRadius}px` : undefined,
    boxShadow: SHADOW_MAP[element.shadow] || "none",
    opacity: (element.opacity ?? 100) / 100,
    WebkitTextStroke:
      element.textOutlineWidth > 0
        ? `${element.textOutlineWidth}px ${element.textOutlineColor || "#FFFFFF"}`
        : undefined,
  };

  if (element.type === "background") {
    return (
      <div
        className="w-full h-full pointer-events-none overflow-hidden"
        style={{
          backgroundColor: element.backgroundColor,
          borderWidth: element.borderWidth ? `${element.borderWidth}px` : 0,
          borderColor: element.borderColor,
          borderStyle: element.borderStyle || "solid",
          borderRadius: element.borderRadius ? `${element.borderRadius}px` : 0,
          boxShadow: SHADOW_MAP[element.shadow] || "none",
          opacity: (element.opacity ?? 100) / 100,
        }}
      >
        {element.src && (
          <img
            src={element.src}
            alt={element.name || "Background"}
            className="w-full h-full pointer-events-none select-none"
            style={{
              objectFit: element.objectFit || "cover",
              objectPosition: `${element.cropX ?? 50}% ${element.cropY ?? 50}%`,
              transform:
                element.cropZoom && element.cropZoom !== 100
                  ? `scale(${element.cropZoom / 100})`
                  : undefined,
            }}
          />
        )}
      </div>
    );
  }

  if (element.type === "shape") {
    const isCircleOrEllipse =
      element.shapeKind === "circle" || element.shapeKind === "ellipse";
    const radius = isCircleOrEllipse
      ? "9999px"
      : element.borderRadius
        ? `${element.borderRadius}px`
        : "0px";

    return (
      <div
        className="w-full h-full pointer-events-none"
        style={{
          backgroundColor: element.backgroundColor || "transparent",
          borderWidth: element.borderWidth ? `${element.borderWidth}px` : 0,
          borderColor: element.borderColor || "#2563EB",
          borderStyle: element.borderStyle || "solid",
          borderRadius: radius,
          boxShadow: SHADOW_MAP[element.shadow] || "none",
          opacity: (element.opacity ?? 100) / 100,
        }}
      />
    );
  }

  if (element.type === "image") {
    return (
      <div
        className="w-full h-full flex items-center justify-center overflow-hidden select-none"
        style={commonStyle}
      >
        {element.src ? (
          <img
            src={element.src}
            alt={element.name || "Certificate image"}
            draggable={false}
            className="w-full h-full pointer-events-none select-none"
            style={{
              objectFit: element.objectFit || "contain",
              objectPosition: `${element.cropX ?? 50}% ${element.cropY ?? 50}%`,
              transform:
                element.cropZoom && element.cropZoom !== 100
                  ? `scale(${element.cropZoom / 100})`
                  : undefined,
            }}
          />
        ) : (
          <span className="px-1 text-[10px] tracking-wider uppercase leading-tight text-center">
            {displayText || "Image"}
          </span>
        )}
      </div>
    );
  }

  if (element.type === "signature") {
    return (
      <div
        className="w-full h-full flex flex-col justify-end items-center select-none px-2"
        style={{
          ...commonStyle,
          backgroundColor: element.backgroundColor,
        }}
      >
        {element.src && (
          <img
            src={element.src}
            alt={element.name || "Signature"}
            draggable={false}
            className="max-h-[60%] w-auto object-contain mb-1 pointer-events-none select-none"
          />
        )}
        <div
          className="w-full border-b mb-1.5"
          style={{ borderColor: element.color || "#374151" }}
        />
        <span className="w-full truncate" style={{ textAlign: element.textAlign }}>
          {displayText || "Signatory"}
        </span>
      </div>
    );
  }

  const hasToken = /\{\{\s*[a-zA-Z0-9_.-]+\s*\}\}/.test(element.text || "");
  const isUnresolved = Boolean(
    !hideValidationBadges && activeRecord && resolved.hasUnresolved
  );
  const isPlaceholder =
    !hideValidationBadges &&
    (element.type === "placeholder" || hasToken) &&
    !activeRecord &&
    !replacePlaceholders &&
    showPlaceholderBadge;

  return (
    <div
      className="w-full h-full flex items-center overflow-hidden select-none px-1"
      style={{
        ...commonStyle,
        justifyContent:
          element.textAlign === "left"
            ? "flex-start"
            : element.textAlign === "right"
              ? "flex-end"
              : "center",
      }}
    >
      <span
        onClick={(e) => {
          if (isUnresolved && onClickUnresolved && resolved.unresolvedTokens[0]) {
            e.stopPropagation();
            onClickUnresolved(resolved.unresolvedTokens[0]);
          }
        }}
        title={
          isUnresolved
            ? `Unmapped placeholder: ${resolved.unresolvedTokens.map((t) => `{{${t}}}`).join(", ")}. Click to configure mapping.`
            : undefined
        }
        className={`w-full whitespace-pre-wrap break-words ${
          isUnresolved
            ? "rounded px-1.5 py-0.5 bg-amber-100/90 text-amber-900 ring-1 ring-inset ring-amber-400 cursor-pointer"
            : isPlaceholder
              ? "rounded px-1.5 py-0.5 bg-[#EFF6FF]/85 ring-1 ring-inset ring-[#BFDBFE]"
              : ""
        }`}
      >
        {displayText}
      </span>
    </div>
  );
}

export default function CertificatePreview({
  templateId,
  elements: customElements,
  orientation: customOrientation,
  canvasDimensions: customDimensions,
  canvasBackground = "#FFFFFF",
  replacePlaceholders = true,
  activeRecord = null,
  columnMappings = {},
  headers = [],
  className = "",
}) {
  const template =
    CERTIFICATE_TEMPLATES.find((t) => t.id === templateId) ||
    CERTIFICATE_TEMPLATES[0];

  const orientation = customOrientation || template.orientation || "landscape";
  const dims =
    customDimensions ||
    CANVAS_DIMENSIONS[orientation] ||
    CANVAS_DIMENSIONS.landscape;
  const elements = customElements || template.elements;

  const previewWidth = 320;
  const scale = previewWidth / dims.width;
  const previewHeight = Math.round(dims.height * scale);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-lg border border-[#252D3A] bg-[#090B10] flex items-center justify-center ${className}`}
      style={{ aspectRatio: orientation === "portrait" ? "4 / 3" : "16 / 11" }}
    >
      <div
        className="relative shadow-sm border border-[#E5E7EB] overflow-hidden shrink-0"
        style={{
          backgroundColor: canvasBackground || "#FFFFFF",
          width: `${previewWidth}px`,
          height: `${previewHeight}px`,
          transform:
            orientation === "portrait" ? "scale(0.68)" : "scale(0.88)",
          transformOrigin: "center center",
        }}
      >
        <div
          style={{
            width: `${dims.width}px`,
            height: `${dims.height}px`,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            position: "relative",
          }}
        >
          {elements
            .filter((el) => el.visible !== false)
            .map((el) => (
              <div
                key={el.id}
                style={{
                  position: "absolute",
                  left: `${el.x}px`,
                  top: `${el.y}px`,
                  width: `${el.width}px`,
                  height: `${el.height}px`,
                  transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                }}
              >
                <CertificateElementContent
                  element={el}
                  replacePlaceholders={replacePlaceholders}
                  activeRecord={activeRecord}
                  columnMappings={columnMappings}
                  headers={headers}
                />
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
