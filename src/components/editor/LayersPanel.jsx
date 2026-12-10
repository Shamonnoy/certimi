"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Copy,
  Eye,
  EyeOff,
  FileSignature,
  Group,
  Hash,
  Image as ImageIcon,
  Lock,
  Pencil,
  Shapes,
  Square,
  Trash2,
  Type,
  Unlock,
} from "lucide-react";

function getLayerIcon(type) {
  switch (type) {
    case "placeholder":
      return Hash;
    case "image":
      return ImageIcon;
    case "signature":
      return FileSignature;
    case "shape":
      return Shapes;
    case "background":
      return Square;
    default:
      return Type;
  }
}

export default function LayersPanel({
  elements,
  selectedIds = [],
  onSelectIds,
  onRename,
  onDuplicate,
  onToggleVisibility,
  onToggleLock,
  onDelete,
  onMoveLayer,
  onMoveToEdge,
}) {
  const [renamingId, setRenamingId] = useState(null);
  const [draftName, setDraftName] = useState("");
  const reversed = [...elements].reverse();

  const handleRowClick = (e, elementId) => {
    if (e.ctrlKey || e.metaKey) {
      if (selectedIds.includes(elementId)) {
        onSelectIds(selectedIds.filter((id) => id !== elementId));
      } else {
        onSelectIds([...selectedIds, elementId]);
      }
      return;
    }
    onSelectIds([elementId]);
  };

  const commitRename = (id) => {
    const trimmed = draftName.trim();
    if (trimmed) {
      onRename(id, trimmed);
    }
    setRenamingId(null);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
          Layers
        </h2>
        <span className="rounded bg-[#161B26] border border-[#252D3A] px-1.5 py-0.5 text-[11px] font-medium text-[#9CA3AF] tabular-nums">
          {elements.length}
        </span>
      </div>

      {reversed.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[#252D3A] bg-[#161B26] px-3 py-6 text-center text-xs text-[#9CA3AF]">
          No layers on canvas. Add a component to begin.
        </p>
      ) : (
        <ul className="space-y-1" aria-label="Canvas layers">
          {reversed.map((element, revIndex) => {
            const Icon = getLayerIcon(element.type);
            const isSelected = selectedIds.includes(element.id);
            const isVisible = element.visible !== false;
            const originalIndex = elements.length - 1 - revIndex;
            const isRenaming = renamingId === element.id;

            return (
              <li
                key={element.id}
                className={`group rounded-lg border px-2 py-1.5 transition-colors ${
                  isSelected
                    ? "border-[#3B82F6] bg-[#3B82F6]/15"
                    : "border-transparent bg-transparent hover:border-[#252D3A] hover:bg-[#161B26]"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => handleRowClick(e, element.id)}
                    onDoubleClick={() => {
                      setRenamingId(element.id);
                      setDraftName(element.name);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer focus:outline-none"
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded ${
                        isSelected
                          ? "bg-[#3B82F6]/20 text-[#60A5FA]"
                          : "bg-[#161B26] text-[#9CA3AF]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>

                    <div className="min-w-0 flex-1">
                      {isRenaming ? (
                        <input
                          autoFocus
                          type="text"
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          onBlur={() => commitRename(element.id)}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === "Enter") commitRename(element.id);
                            if (e.key === "Escape") setRenamingId(null);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="h-5 w-full rounded border border-[#3B82F6] bg-[#0D1117] px-1 text-xs text-[#F9FAFB] focus:outline-none"
                        />
                      ) : (
                        <>
                          <div className="flex items-center gap-1 min-w-0">
                            <p
                              className={`truncate text-xs font-medium ${
                                isSelected ? "text-[#F9FAFB]" : "text-[#E5E7EB]"
                              } ${!isVisible ? "opacity-45 line-through" : ""}`}
                            >
                              {element.name}
                            </p>
                            {element.groupId && (
                              <Group
                                className="h-3 w-3 shrink-0 text-[#60A5FA]"
                                aria-label="Grouped element"
                              />
                            )}
                          </div>
                          <p className="truncate text-[10px] capitalize text-[#6B7280]">
                            {element.type}
                          </p>
                        </>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleVisibility(element.id)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-[#9CA3AF] hover:bg-[#111827] hover:text-[#F9FAFB] cursor-pointer"
                      title={isVisible ? "Hide layer" : "Show layer"}
                      aria-label={
                        isVisible
                          ? `Hide ${element.name}`
                          : `Show ${element.name}`
                      }
                    >
                      {isVisible ? (
                        <Eye className="h-3.5 w-3.5" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5 text-[#6B7280]" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleLock(element.id)}
                      className={`inline-flex h-6 w-6 items-center justify-center rounded hover:bg-[#111827] cursor-pointer ${
                        element.locked
                          ? "text-[#60A5FA]"
                          : "text-[#9CA3AF] hover:text-[#F9FAFB]"
                      }`}
                      title={element.locked ? "Unlock layer" : "Lock layer"}
                      aria-label={
                        element.locked
                          ? `Unlock ${element.name}`
                          : `Lock ${element.name}`
                      }
                    >
                      {element.locked ? (
                        <Lock className="h-3.5 w-3.5" />
                      ) : (
                        <Unlock className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(element.id)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-[#9CA3AF] hover:bg-[#EF4444]/15 hover:text-[#F87171] cursor-pointer"
                      title="Delete layer"
                      aria-label={`Delete ${element.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Quick Layer Order & Duplicate bar for selected/hovered item */}
                {isSelected && !isRenaming && (
                  <div className="mt-1.5 flex items-center justify-between border-t border-[#252D3A]/80 pt-1 text-[10px]">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onMoveToEdge(originalIndex, "front")}
                        disabled={originalIndex === elements.length - 1}
                        className="inline-flex h-5 w-5 items-center justify-center rounded text-[#9CA3AF] hover:bg-[#111827] hover:text-[#F9FAFB] disabled:opacity-30 cursor-pointer"
                        title="Bring to front"
                        aria-label="Bring to front"
                      >
                        <ArrowUpToLine className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveLayer(originalIndex, 1)}
                        disabled={originalIndex === elements.length - 1}
                        className="inline-flex h-5 w-5 items-center justify-center rounded text-[#9CA3AF] hover:bg-[#111827] hover:text-[#F9FAFB] disabled:opacity-30 cursor-pointer"
                        title="Bring forward"
                        aria-label="Bring forward"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveLayer(originalIndex, -1)}
                        disabled={originalIndex === 0}
                        className="inline-flex h-5 w-5 items-center justify-center rounded text-[#9CA3AF] hover:bg-[#111827] hover:text-[#F9FAFB] disabled:opacity-30 cursor-pointer"
                        title="Send backward"
                        aria-label="Send backward"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveToEdge(originalIndex, "back")}
                        disabled={originalIndex === 0}
                        className="inline-flex h-5 w-5 items-center justify-center rounded text-[#9CA3AF] hover:bg-[#111827] hover:text-[#F9FAFB] disabled:opacity-30 cursor-pointer"
                        title="Send to back"
                        aria-label="Send to back"
                      >
                        <ArrowDownToLine className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(element.id);
                          setDraftName(element.name);
                        }}
                        className="inline-flex h-5 items-center gap-1 rounded px-1.5 text-[#9CA3AF] hover:bg-[#111827] hover:text-[#F9FAFB] cursor-pointer"
                        title="Rename layer"
                      >
                        <Pencil className="h-2.5 w-2.5" />
                        <span>Rename</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicate(element.id)}
                        className="inline-flex h-5 items-center gap-1 rounded px-1.5 text-[#9CA3AF] hover:bg-[#111827] hover:text-[#F9FAFB] cursor-pointer"
                        title="Duplicate layer"
                      >
                        <Copy className="h-2.5 w-2.5" />
                        <span>Duplicate</span>
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
