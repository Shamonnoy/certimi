export function createUniqueId(prefix = "el") {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function snapValue(value, gridSize = 12) {
  if (!gridSize || gridSize <= 1) return Math.round(value);
  return Math.round(value / gridSize) * gridSize;
}

export function getBoundingBox(items) {
  if (!items || items.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const item of items) {
    minX = Math.min(minX, item.x);
    minY = Math.min(minY, item.y);
    maxX = Math.max(maxX, item.x + item.width);
    maxY = Math.max(maxY, item.y + item.height);
  }
  return {
    x: minX,
    y: minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

export function computeResizedRect(
  handle,
  initialRect,
  dx,
  dy,
  keepAspectRatio = false,
  minW = 16,
  minH = 4
) {
  let { x, y, width, height } = initialRect;
  const aspect = initialRect.width / Math.max(1, initialRect.height);

  const hasWest = handle.includes("w");
  const hasEast = handle.includes("e");
  const hasNorth = handle.includes("n");
  const hasSouth = handle.includes("s");

  if (hasEast) {
    width = Math.max(minW, initialRect.width + dx);
  }
  if (hasWest) {
    const nextW = Math.max(minW, initialRect.width - dx);
    x = initialRect.x + (initialRect.width - nextW);
    width = nextW;
  }
  if (hasSouth) {
    height = Math.max(minH, initialRect.height + dy);
  }
  if (hasNorth) {
    const nextH = Math.max(minH, initialRect.height - dy);
    y = initialRect.y + (initialRect.height - nextH);
    height = nextH;
  }

  if (keepAspectRatio && (hasEast || hasWest) && (hasNorth || hasSouth)) {
    const widthDelta = Math.abs(width - initialRect.width);
    const heightDelta = Math.abs(height - initialRect.height);
    if (widthDelta >= heightDelta) {
      const targetH = Math.max(minH, width / aspect);
      if (hasNorth) {
        y = initialRect.y + (initialRect.height - targetH);
      }
      height = targetH;
    } else {
      const targetW = Math.max(minW, height * aspect);
      if (hasWest) {
        x = initialRect.x + (initialRect.width - targetW);
      }
      width = targetW;
    }
  } else if (keepAspectRatio && (hasEast || hasWest) && !hasNorth && !hasSouth) {
    height = Math.max(minH, width / aspect);
  } else if (keepAspectRatio && (hasNorth || hasSouth) && !hasEast && !hasWest) {
    width = Math.max(minW, height * aspect);
  }

  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  };
}

export function computeSmartGuides(
  movingRect,
  otherElements,
  canvasDims,
  threshold = 5
) {
  const guides = [];
  let snapDx = 0;
  let snapDy = 0;

  const movingCenterX = movingRect.x + movingRect.width / 2;
  const movingCenterY = movingRect.y + movingRect.height / 2;
  const movingRight = movingRect.x + movingRect.width;
  const movingBottom = movingRect.y + movingRect.height;

  const xTargets = [
    { pos: canvasDims.width / 2, type: "center" },
  ];
  const yTargets = [
    { pos: canvasDims.height / 2, type: "center" },
  ];

  for (const el of otherElements) {
    if (el.visible === false) continue;
    xTargets.push(
      { pos: el.x, type: "edge" },
      { pos: el.x + el.width / 2, type: "center" },
      { pos: el.x + el.width, type: "edge" }
    );
    yTargets.push(
      { pos: el.y, type: "edge" },
      { pos: el.y + el.height / 2, type: "center" },
      { pos: el.y + el.height, type: "edge" }
    );
  }

  let bestXDist = threshold + 1;
  let matchedX = null;
  for (const target of xTargets) {
    const candidates = [
      { delta: target.pos - movingRect.x, pos: target.pos },
      { delta: target.pos - movingCenterX, pos: target.pos },
      { delta: target.pos - movingRight, pos: target.pos },
    ];
    for (const c of candidates) {
      const dist = Math.abs(c.delta);
      if (dist < bestXDist) {
        bestXDist = dist;
        snapDx = c.delta;
        matchedX = c.pos;
      }
    }
  }
  if (matchedX !== null && bestXDist <= threshold) {
    guides.push({ axis: "x", pos: matchedX });
  } else {
    snapDx = 0;
  }

  let bestYDist = threshold + 1;
  let matchedY = null;
  for (const target of yTargets) {
    const candidates = [
      { delta: target.pos - movingRect.y, pos: target.pos },
      { delta: target.pos - movingCenterY, pos: target.pos },
      { delta: target.pos - movingBottom, pos: target.pos },
    ];
    for (const c of candidates) {
      const dist = Math.abs(c.delta);
      if (dist < bestYDist) {
        bestYDist = dist;
        snapDy = c.delta;
        matchedY = c.pos;
      }
    }
  }
  if (matchedY !== null && bestYDist <= threshold) {
    guides.push({ axis: "y", pos: matchedY });
  } else {
    snapDy = 0;
  }

  return {
    snapDx: Math.round(snapDx),
    snapDy: Math.round(snapDy),
    guides,
  };
}

export function alignElements(elements, selectedIds, alignment, canvasDims) {
  const selected = elements.filter(
    (el) => selectedIds.includes(el.id) && !el.locked
  );
  if (selected.length === 0) return elements;

  const isSingle = selected.length === 1;
  const bounds = isSingle
    ? { x: 0, y: 0, width: canvasDims.width, height: canvasDims.height }
    : getBoundingBox(selected);

  const updates = new Map();

  if (alignment === "distribute-h" && selected.length >= 3) {
    const sorted = [...selected].sort((a, b) => a.x - b.x);
    const totalWidths = sorted.reduce((acc, el) => acc + el.width, 0);
    const span =
      sorted[sorted.length - 1].x +
      sorted[sorted.length - 1].width -
      sorted[0].x;
    const gap = (span - totalWidths) / (sorted.length - 1);
    let cursor = sorted[0].x;
    for (const el of sorted) {
      updates.set(el.id, { x: Math.round(cursor) });
      cursor += el.width + gap;
    }
  } else if (alignment === "distribute-v" && selected.length >= 3) {
    const sorted = [...selected].sort((a, b) => a.y - b.y);
    const totalHeights = sorted.reduce((acc, el) => acc + el.height, 0);
    const span =
      sorted[sorted.length - 1].y +
      sorted[sorted.length - 1].height -
      sorted[0].y;
    const gap = (span - totalHeights) / (sorted.length - 1);
    let cursor = sorted[0].y;
    for (const el of sorted) {
      updates.set(el.id, { y: Math.round(cursor) });
      cursor += el.height + gap;
    }
  } else {
    for (const el of selected) {
      switch (alignment) {
        case "left":
          updates.set(el.id, { x: Math.round(bounds.x) });
          break;
        case "center-h":
          updates.set(el.id, {
            x: Math.round(bounds.x + (bounds.width - el.width) / 2),
          });
          break;
        case "right":
          updates.set(el.id, {
            x: Math.round(bounds.x + bounds.width - el.width),
          });
          break;
        case "top":
          updates.set(el.id, { y: Math.round(bounds.y) });
          break;
        case "center-v":
          updates.set(el.id, {
            y: Math.round(bounds.y + (bounds.height - el.height) / 2),
          });
          break;
        case "bottom":
          updates.set(el.id, {
            y: Math.round(bounds.y + bounds.height - el.height),
          });
          break;
        case "center-canvas":
          updates.set(el.id, {
            x: Math.round((canvasDims.width - el.width) / 2),
            y: Math.round((canvasDims.height - el.height) / 2),
          });
          break;
        default:
          break;
      }
    }
  }

  return elements.map((el) =>
    updates.has(el.id) ? { ...el, ...updates.get(el.id) } : el
  );
}

const ALLOWED_IMAGE_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
]);

function sanitizeSvgString(rawSvg) {
  // Strip script tags, foreignObject, and inline event handlers for safe rendering as data URL
  return rawSvg
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

export function readImageFileSafely(file, maxBytes = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No file selected."));
      return;
    }
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const isAllowedExt = ["png", "jpg", "jpeg", "webp", "svg"].includes(ext);
    if (!ALLOWED_IMAGE_MIME.has(file.type) && !isAllowedExt) {
      reject(new Error("Unsupported image format. Use PNG, JPG, WebP, or SVG."));
      return;
    }
    if (file.size > maxBytes) {
      reject(new Error("Image exceeds the 8 MB size limit."));
      return;
    }

    if (file.type === "image/svg+xml" || ext === "svg") {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const clean = sanitizeSvgString(String(reader.result || ""));
          const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(clean)}`;
          resolve({ src: encoded, name: file.name.replace(/\.[^.]+$/, "") });
        } catch {
          reject(new Error("Failed to read SVG file."));
        }
      };
      reader.onerror = () => reject(new Error("Failed to read SVG file."));
      reader.readAsText(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const img = new window.Image();
      img.onload = () => {
        resolve({
          src: dataUrl,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          name: file.name.replace(/\.[^.]+$/, ""),
        });
      };
      img.onerror = () => reject(new Error("Invalid or corrupted image file."));
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}
