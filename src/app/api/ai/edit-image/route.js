import { NextResponse } from "next/server";
import { AiImageEditError, editCertificateImage } from "@/lib/ai/qwenImageEdit";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request) {
  try {
    const contentType = request.headers.get("content-type") || "";
    let imageBlob = null;
    let prompt = "";
    let provider = "gemini-live";
    let canvasBackground = "#FFFFFF";
    let elements = [];
    let isReferenceUpload = false;
    let width;
    let height;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("image");
      prompt = String(formData.get("prompt") || "");
      if (formData.get("provider")) {
        provider = String(formData.get("provider"));
      }
      if (formData.get("canvasBackground")) {
        canvasBackground = String(formData.get("canvasBackground"));
      }
      if (formData.get("isReferenceUpload") === "true") {
        isReferenceUpload = true;
      }
      if (formData.get("elements")) {
        try {
          const parsed = JSON.parse(String(formData.get("elements")));
          if (Array.isArray(parsed)) elements = parsed;
        } catch {
          // Ignore invalid elements JSON
        }
      }
      const rawW = formData.get("width");
      const rawH = formData.get("height");
      width = rawW ? Number(rawW) : undefined;
      height = rawH ? Number(rawH) : undefined;

      if (file && typeof file === "object" && typeof file.arrayBuffer === "function") {
        imageBlob = file;
      }
    } else if (contentType.includes("application/json")) {
      const body = await request.json();
      prompt = String(body?.prompt || "");
      if (body?.provider) {
        provider = String(body.provider);
      }
      if (body?.canvasBackground) {
        canvasBackground = String(body.canvasBackground);
      }
      if (Array.isArray(body?.elements)) {
        elements = body.elements;
      }
      if (body?.isReferenceUpload === true) {
        isReferenceUpload = true;
      }
      width = body?.width ? Number(body.width) : undefined;
      height = body?.height ? Number(body.height) : undefined;

      const dataUrl = String(body?.imageDataUrl || "");
      const match = /^data:(image\/(?:png|jpeg|jpg));base64,([A-Za-z0-9+/=]+)$/i.exec(
        dataUrl
      );
      if (match) {
        const mime = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
        const bytes = Buffer.from(match[2], "base64");
        imageBlob = new Blob([bytes], { type: mime });
      }
    } else {
      return NextResponse.json(
        { error: "Unsupported Content-Type. Use multipart/form-data or application/json." },
        { status: 415 }
      );
    }

    const result = await editCertificateImage({
      imageBlob,
      prompt,
      provider,
      canvasBackground,
      elements,
      isReferenceUpload,
      width,
      height,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AiImageEditError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Unexpected error while processing AI image edit.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
