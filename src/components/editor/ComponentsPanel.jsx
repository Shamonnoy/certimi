"use client";

import { useRef, useState } from "react";
import {
  Award,
  Building2,
  Calendar,
  Circle,
  FileSignature,
  Hash,
  Heading,
  Image as ImageIcon,
  Layers,
  Minus,
  RectangleHorizontal,
  SeparatorHorizontal,
  SeparatorVertical,
  Square,
  Type,
  Upload,
  User,
} from "lucide-react";
import { COMPONENT_PALETTE } from "@/lib/mockData";
import { readImageFileSafely } from "@/lib/canvasGeometry";

const ICON_MAP = {
  image: ImageIcon,
  full_name: User,
  course_name: Award,
  event_name: Calendar,
  date: Calendar,
  certificate_id: Hash,
  organization: Building2,
  signature: FileSignature,
  heading: Heading,
  subheading: Type,
  custom_text: Type,
  shape_rect: Square,
  shape_rounded: RectangleHorizontal,
  shape_circle: Circle,
  shape_ellipse: Circle,
  shape_line: Minus,
  shape_h_divider: SeparatorHorizontal,
  shape_v_divider: SeparatorVertical,
  background: Square,
};

const GROUPS = [
  { id: "placeholders", label: "Dynamic Placeholders" },
  { id: "text", label: "Text Elements" },
  { id: "media", label: "Media & Signature" },
  { id: "shapes", label: "Shapes & Frames" },
];

export default function ComponentsPanel({ onAddComponent, onUploadImage }) {
  const fileInputRef = useRef(null);
  const [uploadError, setUploadError] = useState(null);

  const handleImagePicked = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError(null);
    try {
      const result = await readImageFileSafely(file);
      onUploadImage(result);
    } catch (err) {
      setUploadError(err.message || "Failed to load image.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
          Components
        </h2>
        <span className="text-[11px] text-[#6B7280]">Click to add</span>
      </div>

      {/* Real Image Upload (PNG, JPG, WebP, SVG) */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
        onChange={handleImagePicked}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="w-full flex items-center justify-center gap-2 rounded-lg border border-dashed border-[#252D3A] bg-[#161B26] px-3 py-2.5 text-xs font-medium text-[#9CA3AF] hover:border-[#3B82F6] hover:bg-[#3B82F6]/10 hover:text-[#60A5FA] transition-colors cursor-pointer"
      >
        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Upload Image, Logo or Seal</span>
      </button>

      {uploadError && (
        <p className="rounded-md border border-[#EF4444]/40 bg-[#EF4444]/10 px-2.5 py-1.5 text-[11px] text-[#FCA5A5]">
          {uploadError}
        </p>
      )}

      {GROUPS.map((group) => {
        const items = COMPONENT_PALETTE.filter((c) => c.category === group.id);
        if (items.length === 0) return null;

        return (
          <div key={group.id} className="space-y-2">
            <p className="text-[11px] font-medium text-[#6B7280]">
              {group.label}
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {items.map((item) => {
                const Icon = ICON_MAP[item.key] || Layers;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onAddComponent(item)}
                    title={item.description}
                    className="group flex items-center gap-2 rounded-lg border border-[#252D3A] bg-[#161B26] px-2.5 py-2 text-left transition-colors hover:border-[#3B82F6] hover:bg-[#3B82F6]/10 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#111827] text-[#9CA3AF] group-hover:bg-[#3B82F6]/15 group-hover:text-[#60A5FA] transition-colors">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-[#F9FAFB]">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
