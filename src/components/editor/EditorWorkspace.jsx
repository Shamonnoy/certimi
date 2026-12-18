"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CANVAS_DIMENSIONS,
  CANVAS_PRESETS,
  CERTIFICATE_TEMPLATES,
  COMPONENT_PALETTE,
  DEFAULT_PROJECTS,
} from "@/lib/mockData";
import {
  alignElements,
  createUniqueId,
} from "@/lib/canvasGeometry";
import { migrateLegacyMappings } from "@/lib/mapping/mappingEngine";
import { suggestColumnMappings } from "@/lib/participantData";
import {
  clearEditorDraft,
  loadEditorDraft,
  loadLargeProjectPayload,
  loadUiSessionState,
  saveEditorDraft,
  saveUiSessionState,
  useProjectsStore,
  useSettingsStore,
} from "@/lib/projectsStore";
import EditorToolbar from "./EditorToolbar";
import PropertiesPanel from "./PropertiesPanel";
import CertificateCanvas from "./CertificateCanvas";
import ComponentsPanel from "./ComponentsPanel";
import LayersPanel from "./LayersPanel";
import DataPanel from "./DataPanel";
import AiDesignAssistantPanel from "./AiDesignAssistantPanel";
import PanelResizeHandle from "./PanelResizeHandle";
import { ExportModal, PreviewModal } from "./EditorModals";
import { applyAiBackgroundToElements } from "@/lib/ai/imageProcessing";

const PANEL_WIDTHS_STORAGE_KEY = "certimi.panel_widths.v1";
const DEFAULT_PANEL_WIDTHS = { left: 288, right: 320, ai: 400 };
const PANEL_WIDTH_BOUNDS = {
  left: { min: 220, max: 440 },
  right: { min: 240, max: 520 },
  ai: { min: 300, max: 600 },
};

function resolvePresetFromDimensions(dims, orientation) {
  for (const preset of Object.values(CANVAS_PRESETS)) {
    if (preset.width === dims.width && preset.height === dims.height) {
      return preset.id;
    }
  }
  return orientation === "portrait" ? "a4-portrait" : "a4-landscape";
}

function resolveInitialDocument(templateId, projectId, storedProjects, settings) {
  if (projectId) {
    const project =
      storedProjects.find((p) => p.id === projectId) ||
      DEFAULT_PROJECTS.find((p) => p.id === projectId);
    if (project) {
      const template =
        CERTIFICATE_TEMPLATES.find((t) => t.id === project.templateId) ||
        CERTIFICATE_TEMPLATES[0];
      const orientation = project.orientation || template.orientation || "landscape";
      const dims =
        project.canvasDimensions ||
        CANVAS_DIMENSIONS[orientation] ||
        CANVAS_DIMENSIONS.landscape;
      return {
        id: project.id,
        name: project.name,
        templateId: template.id,
        orientation,
        canvasDimensions: dims,
        canvasPreset:
          project.canvasPreset || resolvePresetFromDimensions(dims, orientation),
        canvasBackground: project.canvasBackground || "#FFFFFF",
        elements: project.elements
          ? structuredClone(project.elements)
          : structuredClone(template.elements),
        dataset: project.dataset || null,
        columnMappings: migrateLegacyMappings(
          project.columnMappings || {},
          project.dataset?.headers || []
        ),
        selectedRecordIndex: project.selectedRecordIndex ?? 0,
        hasExternalPayload: Boolean(project.hasExternalPayload),
      };
    }
  }

  if (templateId) {
    const template = CERTIFICATE_TEMPLATES.find((t) => t.id === templateId);
    if (template) {
      const dims =
        CANVAS_DIMENSIONS[template.orientation] || CANVAS_DIMENSIONS.landscape;
      return {
        id: `proj-${template.id}-${Date.now().toString(36)}`,
        name: `${template.name} Draft`,
        templateId: template.id,
        orientation: template.orientation,
        canvasDimensions: dims,
        canvasPreset: resolvePresetFromDimensions(dims, template.orientation),
        canvasBackground: "#FFFFFF",
        elements: structuredClone(template.elements),
        dataset: null,
        columnMappings: {},
        selectedRecordIndex: 0,
        hasExternalPayload: false,
      };
    }
  }

  const defaultOrientation = settings?.defaultOrientation || "landscape";
  const defaultTemplate =
    CERTIFICATE_TEMPLATES.find((t) => t.orientation === defaultOrientation) ||
    CERTIFICATE_TEMPLATES[0];
  const dims =
    CANVAS_DIMENSIONS[defaultOrientation] || CANVAS_DIMENSIONS.landscape;

  return {
    id: `proj-untitled-${Date.now().toString(36)}`,
    name: "Untitled Certificate",
    templateId: defaultTemplate.id,
    orientation: defaultOrientation,
    canvasDimensions: dims,
    canvasPreset: resolvePresetFromDimensions(dims, defaultOrientation),
    canvasBackground: "#FFFFFF",
    elements: structuredClone(defaultTemplate.elements),
    dataset: null,
    columnMappings: {},
    selectedRecordIndex: 0,
    hasExternalPayload: false,
  };
}

export default function EditorWorkspace({
  initialTemplateId = null,
  initialProjectId = null,
}) {
  const router = useRouter();
  const { settings } = useSettingsStore();
  const { projects, saveProjectSnapshot } = useProjectsStore();
  const projectsRef = useRef(projects);

  useEffect(() => {
    projectsRef.current = projects;
  }, [projects]);

  const [initialDoc] = useState(() =>
    resolveInitialDocument(initialTemplateId, initialProjectId, projects, settings)
  );

  const draftKey = initialProjectId
    ? `project:${initialProjectId}`
    : initialTemplateId
      ? `template:${initialTemplateId}`
      : "active-workspace";

  const [projectId, setProjectId] = useState(initialDoc.id);
  const [projectName, setProjectName] = useState(initialDoc.name);
  const [canvasDimensions, setCanvasDimensions] = useState(
    initialDoc.canvasDimensions
  );
  const [canvasPreset, setCanvasPreset] = useState(initialDoc.canvasPreset);
  const [canvasBackground, setCanvasBackground] = useState(
    initialDoc.canvasBackground
  );
  const [elements, setElements] = useState(initialDoc.elements);
  const [selectedIds, setSelectedIds] = useState(
    initialDoc.elements[2]?.id
      ? [initialDoc.elements[2].id]
      : initialDoc.elements[0]?.id
        ? [initialDoc.elements[0].id]
        : []
  );

  const [editingId, setEditingId] = useState(null);
  const [activeTool, setActiveTool] = useState("select");

  // Participant Dataset & Mapping state
  const [dataset, setDataset] = useState(initialDoc.dataset);
  const [columnMappings, setColumnMappings] = useState(
    initialDoc.columnMappings
  );
  const [selectedRecordIndex, setSelectedRecordIndex] = useState(
    initialDoc.selectedRecordIndex
  );
  const [selectedRowIndices, setSelectedRowIndices] = useState([]);
  const [editingPlaceholderKey, setEditingPlaceholderKey] = useState(null);

  // History stack
  const [history, setHistory] = useState([initialDoc.elements]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const clipboardRef = useRef([]);
  const draftHydratedRef = useRef(false);
  const [isWorkspaceReady, setIsWorkspaceReady] = useState(false);

  const [zoom, setZoom] = useState(0.85);
  const [canvasScroll, setCanvasScroll] = useState({ left: 0, top: 0 });
  const [restoredScroll, setRestoredScroll] = useState(null);
  const [showGrid, setShowGrid] = useState(Boolean(settings.showGridByDefault));
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);
  const [aiBackupState, setAiBackupState] = useState(null);
  const [panelWidths, setPanelWidths] = useState(DEFAULT_PANEL_WIDTHS);

  const persistPanelWidths = useCallback((nextWidths) => {
    try {
      window.localStorage.setItem(
        PANEL_WIDTHS_STORAGE_KEY,
        JSON.stringify(nextWidths)
      );
    } catch {
      // Ignore storage errors
    }
  }, []);

  const [leftPanelOpen, setLeftPanelOpen] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState(false);
  // Default to "data" tab when no dataset has been imported
  const [rightTab, setRightTab] = useState(
    initialDoc.dataset ? "components" : "data"
  );

  // Restore saved external payload & active editor draft on mount before enabling auto-save
  useEffect(() => {
    let cancelled = false;

    async function hydrateWorkspace() {
      let restoredElements = null;
      let restoredDataset = null;
      let restoredMappings = null;
      let restoredRecordIdx = null;
      let restoredSelectedIds = null;
      let restoredScrollPos = null;

      if (initialDoc.hasExternalPayload) {
        const payload = await loadLargeProjectPayload(initialDoc.id);
        if (!cancelled && payload) {
          if (Array.isArray(payload.elements) && payload.elements.length > 0) {
            restoredElements = payload.elements;
          }
          if (payload.dataset && Array.isArray(payload.dataset.headers) && Array.isArray(payload.dataset.rows)) {
            restoredDataset = payload.dataset;
          }
          if (payload.columnMappings && typeof payload.columnMappings === "object") {
            restoredMappings = payload.columnMappings;
          }
          if (typeof payload.selectedRecordIndex === "number") {
            restoredRecordIdx = payload.selectedRecordIndex;
          }
        }
      }

      const draft = await loadEditorDraft(draftKey);
      const uiSession = loadUiSessionState(draftKey);

      if (!cancelled) {
        try {
          const rawWidths = window.localStorage.getItem(PANEL_WIDTHS_STORAGE_KEY);
          if (rawWidths) {
            const parsed = JSON.parse(rawWidths);
            if (parsed && typeof parsed === "object") {
              const clampWidth = (val, bounds, fallback) => {
                const n = Number(val);
                return Number.isFinite(n)
                  ? Math.max(bounds.min, Math.min(bounds.max, Math.round(n)))
                  : fallback;
              };
              setPanelWidths({
                left: clampWidth(parsed.left, PANEL_WIDTH_BOUNDS.left, DEFAULT_PANEL_WIDTHS.left),
                right: clampWidth(parsed.right, PANEL_WIDTH_BOUNDS.right, DEFAULT_PANEL_WIDTHS.right),
                ai: clampWidth(parsed.ai, PANEL_WIDTH_BOUNDS.ai, DEFAULT_PANEL_WIDTHS.ai),
              });
            }
          }
        } catch {
          // Ignore storage errors
        }
      }

      if (!cancelled && draft && typeof draft === "object") {
        if (typeof draft.projectId === "string" && draft.projectId.trim()) {
          const isTempSession =
            draftKey === "active-workspace" || draftKey.startsWith("template:");
          const alreadySaved = projectsRef.current.some(
            (p) => p.id === draft.projectId
          );
          if (!isTempSession || !alreadySaved) {
            setProjectId(draft.projectId);
          }
        }
        if (typeof draft.projectName === "string" && draft.projectName.trim()) {
          setProjectName(draft.projectName);
        }
        if (
          draft.canvasDimensions &&
          Number.isFinite(draft.canvasDimensions.width) &&
          Number.isFinite(draft.canvasDimensions.height) &&
          draft.canvasDimensions.width >= 100 &&
          draft.canvasDimensions.height >= 100
        ) {
          setCanvasDimensions(draft.canvasDimensions);
        }
        if (typeof draft.canvasPreset === "string") {
          setCanvasPreset(draft.canvasPreset);
        }
        if (typeof draft.canvasBackground === "string" && draft.canvasBackground) {
          setCanvasBackground(draft.canvasBackground);
        }
        if (Array.isArray(draft.elements) && draft.elements.length > 0) {
          restoredElements = draft.elements;
        }
        if (
          draft.dataset &&
          typeof draft.dataset === "object" &&
          Array.isArray(draft.dataset.headers) &&
          Array.isArray(draft.dataset.rows)
        ) {
          restoredDataset = draft.dataset;
        }
        if (draft.columnMappings && typeof draft.columnMappings === "object") {
          restoredMappings = draft.columnMappings;
        }
        if (typeof draft.selectedRecordIndex === "number") {
          restoredRecordIdx = draft.selectedRecordIndex;
        }
        if (Array.isArray(draft.selectedIds)) {
          restoredSelectedIds = draft.selectedIds;
        }
        if (typeof draft.zoom === "number" && draft.zoom >= 0.25 && draft.zoom <= 2) {
          setZoom(draft.zoom);
        }
        if (
          draft.canvasScroll &&
          typeof draft.canvasScroll.left === "number" &&
          typeof draft.canvasScroll.top === "number"
        ) {
          restoredScrollPos = draft.canvasScroll;
        }
        if (draft.activeTool === "select" || draft.activeTool === "pan") {
          setActiveTool(draft.activeTool);
        }
        if (typeof draft.showGrid === "boolean") {
          setShowGrid(draft.showGrid);
        }
        if (typeof draft.snapToGrid === "boolean") {
          setSnapToGrid(draft.snapToGrid);
        }
        if (
          draft.rightTab === "data" ||
          draft.rightTab === "components" ||
          draft.rightTab === "layers"
        ) {
          setRightTab(draft.rightTab);
        }
      }

      // Overlay most recent lightweight UI session state from localStorage
      if (!cancelled && uiSession && typeof uiSession === "object") {
        if (Array.isArray(uiSession.selectedIds)) {
          restoredSelectedIds = uiSession.selectedIds;
        }
        if (typeof uiSession.selectedRecordIndex === "number") {
          restoredRecordIdx = uiSession.selectedRecordIndex;
        }
        if (
          typeof uiSession.zoom === "number" &&
          uiSession.zoom >= 0.25 &&
          uiSession.zoom <= 2
        ) {
          setZoom(uiSession.zoom);
        }
        if (
          uiSession.canvasScroll &&
          typeof uiSession.canvasScroll.left === "number" &&
          typeof uiSession.canvasScroll.top === "number"
        ) {
          restoredScrollPos = uiSession.canvasScroll;
        }
        if (uiSession.activeTool === "select" || uiSession.activeTool === "pan") {
          setActiveTool(uiSession.activeTool);
        }
        if (typeof uiSession.showGrid === "boolean") {
          setShowGrid(uiSession.showGrid);
        }
        if (typeof uiSession.snapToGrid === "boolean") {
          setSnapToGrid(uiSession.snapToGrid);
        }
        if (
          uiSession.rightTab === "data" ||
          uiSession.rightTab === "components" ||
          uiSession.rightTab === "layers"
        ) {
          setRightTab(uiSession.rightTab);
        }
        if (typeof uiSession.leftPanelOpen === "boolean") {
          setLeftPanelOpen(uiSession.leftPanelOpen);
        }
        if (typeof uiSession.rightPanelOpen === "boolean") {
          setRightPanelOpen(uiSession.rightPanelOpen);
        }
      }

      if (!cancelled) {
        const finalElements = restoredElements || initialDoc.elements;
        if (restoredElements) {
          setElements(restoredElements);
          setHistory([restoredElements]);
          setHistoryIndex(0);
        }
        if (restoredSelectedIds !== null) {
          const validIds = new Set(finalElements.map((el) => el.id));
          setSelectedIds(restoredSelectedIds.filter((id) => validIds.has(id)));
        } else if (restoredElements) {
          setSelectedIds(
            restoredElements[0]?.id ? [restoredElements[0].id] : []
          );
        }
        if (restoredDataset) {
          setDataset(restoredDataset);
        }
        if (restoredMappings) {
          setColumnMappings(
            migrateLegacyMappings(
              restoredMappings,
              restoredDataset?.headers || []
            )
          );
        }
        if (typeof restoredRecordIdx === "number") {
          const maxIdx = Math.max(0, (restoredDataset?.rows?.length || 1) - 1);
          setSelectedRecordIndex(Math.max(0, Math.min(restoredRecordIdx, maxIdx)));
        }
        if (restoredScrollPos) {
          setCanvasScroll(restoredScrollPos);
          setRestoredScroll({ ...restoredScrollPos, token: Date.now() });
        }
        draftHydratedRef.current = true;
        setIsWorkspaceReady(true);
      }
    }

    hydrateWorkspace();
    return () => {
      cancelled = true;
    };
  }, [draftKey, initialDoc.hasExternalPayload, initialDoc.id, initialDoc.elements]);

  // Immediate lightweight UI & viewport session persistence (localStorage)
  useEffect(() => {
    if (!draftHydratedRef.current || settings.autoSaveDrafts === false) return;
    saveUiSessionState(draftKey, {
      selectedIds,
      selectedRecordIndex,
      zoom,
      canvasScroll,
      activeTool,
      showGrid,
      snapToGrid,
      rightTab,
      leftPanelOpen,
      rightPanelOpen,
    });
  }, [
    draftKey,
    settings.autoSaveDrafts,
    selectedIds,
    selectedRecordIndex,
    zoom,
    canvasScroll,
    activeTool,
    showGrid,
    snapToGrid,
    rightTab,
    leftPanelOpen,
    rightPanelOpen,
  ]);

  // Debounced auto-save of full project data (elements, dataset, mappings) to IndexedDB
  useEffect(() => {
    if (!draftHydratedRef.current || settings.autoSaveDrafts === false) return;

    const draftPayload = {
      projectId,
      projectName,
      templateId: initialDoc.templateId,
      canvasDimensions,
      canvasPreset,
      canvasBackground,
      elements,
      dataset,
      columnMappings,
      selectedRecordIndex,
      selectedIds,
      zoom,
      canvasScroll,
      activeTool,
      showGrid,
      snapToGrid,
      rightTab,
      updatedAt: Date.now(),
    };

    const timer = window.setTimeout(() => {
      saveEditorDraft(draftKey, draftPayload);
    }, 350);

    const flushDraft = () => {
      saveEditorDraft(draftKey, draftPayload);
    };
    window.addEventListener("pagehide", flushDraft);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pagehide", flushDraft);
    };
  }, [
    draftKey,
    settings.autoSaveDrafts,
    projectId,
    projectName,
    initialDoc.templateId,
    canvasDimensions,
    canvasPreset,
    canvasBackground,
    elements,
    dataset,
    columnMappings,
    selectedRecordIndex,
    selectedIds,
    zoom,
    canvasScroll,
    activeTool,
    showGrid,
    snapToGrid,
    rightTab,
  ]);

  const pushHistory = useCallback(
    (nextElements) => {
      setHistory((prev) => {
        const truncated = prev.slice(0, historyIndex + 1);
        return [...truncated, nextElements];
      });
      setHistoryIndex((prev) => prev + 1);
    },
    [historyIndex]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return;
    const nextIndex = historyIndex - 1;
    setHistoryIndex(nextIndex);
    setElements(history[nextIndex]);
  }, [history, historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const nextIndex = historyIndex + 1;
    setHistoryIndex(nextIndex);
    setElements(history[nextIndex]);
  }, [history, historyIndex]);

  const commitElements = useCallback(
    (nextElements) => {
      setElements(nextElements);
      pushHistory(nextElements);
    },
    [pushHistory]
  );

  const handleBatchUpdateElements = useCallback(
    (nextElements, recordHistory = true) => {
      setElements(nextElements);
      if (recordHistory) {
        pushHistory(nextElements);
      }
    },
    [pushHistory]
  );

  const handleUpdateSingleElement = useCallback(
    (id, patch, recordHistory = true) => {
      const next = elements.map((el) =>
        el.id === id ? { ...el, ...patch } : el
      );
      setElements(next);
      if (recordHistory) {
        pushHistory(next);
      }
    },
    [elements, pushHistory]
  );

  const handleCommitCurrentHistory = useCallback(() => {
    if (history[historyIndex] !== elements) {
      pushHistory(elements);
    }
  }, [elements, history, historyIndex, pushHistory]);

  const handleDeleteIds = useCallback(
    (idsToDelete) => {
      if (!idsToDelete || idsToDelete.length === 0) return;
      const next = elements.filter((el) => !idsToDelete.includes(el.id));
      commitElements(next);
      setSelectedIds((prev) => prev.filter((id) => !idsToDelete.includes(id)));
    },
    [elements, commitElements]
  );

  const handleDuplicateIds = useCallback(
    (idsToDup) => {
      if (!idsToDup || idsToDup.length === 0) return;
      const groupMap = new Map();
      const clones = [];
      for (const el of elements) {
        if (!idsToDup.includes(el.id)) continue;
        let nextGroupId = null;
        if (el.groupId) {
          if (!groupMap.has(el.groupId)) {
            groupMap.set(el.groupId, createUniqueId("grp"));
          }
          nextGroupId = groupMap.get(el.groupId);
        }
        clones.push({
          ...structuredClone(el),
          id: createUniqueId(el.componentKey || el.type || "el"),
          name: `${el.name} Copy`,
          x: el.x + 16,
          y: el.y + 16,
          groupId: nextGroupId,
        });
      }
      if (clones.length === 0) return;
      const next = [...elements, ...clones];
      commitElements(next);
      setSelectedIds(clones.map((c) => c.id));
    },
    [elements, commitElements]
  );

  const handleGroupSelected = useCallback(() => {
    if (selectedIds.length < 2) return;
    const newGroupId = createUniqueId("grp");
    const next = elements.map((el) =>
      selectedIds.includes(el.id) ? { ...el, groupId: newGroupId } : el
    );
    commitElements(next);
  }, [elements, selectedIds, commitElements]);

  const handleUngroupSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const targetGroups = new Set(
      elements
        .filter((el) => selectedIds.includes(el.id) && el.groupId)
        .map((el) => el.groupId)
    );
    if (targetGroups.size === 0) return;
    const next = elements.map((el) =>
      targetGroups.has(el.groupId) ? { ...el, groupId: null } : el
    );
    commitElements(next);
  }, [elements, selectedIds, commitElements]);

  const handleSave = useCallback(async () => {
    const orientation =
      canvasDimensions.height > canvasDimensions.width
        ? "portrait"
        : "landscape";
    const snapshot = {
      id: projectId,
      name: projectName.trim() || "Untitled Certificate",
      templateId: initialDoc.templateId,
      orientation,
      canvasDimensions,
      canvasPreset,
      canvasBackground,
      elements,
      dataset,
      columnMappings,
      selectedRecordIndex,
      lastModified: "Just now",
      certificatesGenerated: dataset?.rows?.length || 0,
    };
    await saveProjectSnapshot(snapshot);
    const targetDraftKey = initialProjectId ? draftKey : `project:${projectId}`;
    const savedDraftPayload = {
      projectId,
      projectName: snapshot.name,
      templateId: initialDoc.templateId,
      canvasDimensions,
      canvasPreset,
      canvasBackground,
      elements,
      dataset,
      columnMappings,
      selectedRecordIndex,
      selectedIds,
      zoom,
      canvasScroll,
      activeTool,
      showGrid,
      snapToGrid,
      rightTab,
      updatedAt: Date.now(),
    };
    await saveEditorDraft(targetDraftKey, savedDraftPayload);
    saveUiSessionState(targetDraftKey, {
      selectedIds,
      selectedRecordIndex,
      zoom,
      canvasScroll,
      activeTool,
      showGrid,
      snapToGrid,
      rightTab,
      leftPanelOpen,
      rightPanelOpen,
    });
    if (!initialProjectId) {
      await clearEditorDraft(draftKey);
      router.replace(`/editor?project=${encodeURIComponent(projectId)}`);
    }
    setJustSaved(true);
    toast.success(`Saved "${snapshot.name}"`);
    window.setTimeout(() => setJustSaved(false), 1800);
  }, [
    saveProjectSnapshot,
    router,
    initialProjectId,
    draftKey,
    projectId,
    initialDoc.templateId,
    projectName,
    canvasDimensions,
    canvasPreset,
    canvasBackground,
    elements,
    dataset,
    columnMappings,
    selectedRecordIndex,
    selectedIds,
    zoom,
    canvasScroll,
    activeTool,
    showGrid,
    snapToGrid,
    rightTab,
    leftPanelOpen,
    rightPanelOpen,
  ]);

  const handleResetWorkspace = useCallback(async () => {
    const confirmed = window.confirm(
      "Start a fresh certificate? This clears the active workspace draft and imported data (previously saved projects in Projects remain safe)."
    );
    if (!confirmed) return;

    await clearEditorDraft(draftKey);
    const fresh = resolveInitialDocument(
      initialTemplateId,
      initialProjectId,
      projects,
      settings
    );
    setProjectId(fresh.id);
    setProjectName(fresh.name);
    setCanvasDimensions(fresh.canvasDimensions);
    setCanvasPreset(fresh.canvasPreset);
    setCanvasBackground(fresh.canvasBackground);
    setElements(fresh.elements);
    setSelectedIds(fresh.elements[0]?.id ? [fresh.elements[0].id] : []);
    setDataset(null);
    setColumnMappings({});
    setSelectedRecordIndex(0);
    setSelectedRowIndices([]);
    setEditingPlaceholderKey(null);
    setZoom(0.85);
    setCanvasScroll({ left: 0, top: 0 });
    setRestoredScroll({ left: 0, top: 0, token: Date.now() });
    setActiveTool("select");
    setHistory([fresh.elements]);
    setHistoryIndex(0);
    setRightTab("data");
  }, [draftKey, initialTemplateId, initialProjectId, projects, settings]);

  // Platform-aware Keyboard Shortcuts (Part 3.12)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (editingId) return;
      const targetTag = e.target?.tagName?.toLowerCase();
      if (
        targetTag === "input" ||
        targetTag === "textarea" ||
        targetTag === "select" ||
        e.target?.isContentEditable
      ) {
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (mod && key === "y") {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (mod && key === "s") {
        e.preventDefault();
        handleSave();
        return;
      }
      if (mod && key === "a") {
        e.preventDefault();
        setSelectedIds(
          elements
            .filter((el) => !el.locked && el.visible !== false)
            .map((el) => el.id)
        );
        return;
      }
      if (mod && key === "c") {
        if (selectedIds.length === 0) return;
        e.preventDefault();
        clipboardRef.current = elements
          .filter((el) => selectedIds.includes(el.id))
          .map((el) => structuredClone(el));
        return;
      }
      if (mod && key === "v") {
        if (clipboardRef.current.length === 0) return;
        e.preventDefault();
        const pasted = clipboardRef.current.map((el) => ({
          ...structuredClone(el),
          id: createUniqueId(el.componentKey || el.type || "el"),
          name: `${el.name} Copy`,
          x: el.x + 20,
          y: el.y + 20,
          groupId: null,
        }));
        clipboardRef.current = pasted.map((p) => structuredClone(p));
        commitElements([...elements, ...pasted]);
        setSelectedIds(pasted.map((p) => p.id));
        return;
      }
      if (mod && key === "d") {
        if (selectedIds.length === 0) return;
        e.preventDefault();
        handleDuplicateIds(selectedIds);
        return;
      }
      if (mod && key === "g") {
        e.preventDefault();
        if (e.shiftKey) handleUngroupSelected();
        else handleGroupSelected();
        return;
      }
      if (e.key === "Escape") {
        setSelectedIds([]);
        setActiveTool("select");
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedIds.length === 0) return;
        e.preventDefault();
        handleDeleteIds(selectedIds);
        return;
      }
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key) &&
        selectedIds.length > 0
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx =
          e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy =
          e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        const next = elements.map((el) =>
          selectedIds.includes(el.id) && !el.locked
            ? { ...el, x: el.x + dx, y: el.y + dy }
            : el
        );
        commitElements(next);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    editingId,
    elements,
    selectedIds,
    handleUndo,
    handleRedo,
    handleSave,
    handleDeleteIds,
    handleDuplicateIds,
    handleGroupSelected,
    handleUngroupSelected,
    commitElements,
  ]);

  const handleAddComponent = (preset) => {
    const id = createUniqueId(preset.key);
    const newElement = {
      id,
      name: preset.label,
      type: preset.defaultType,
      componentKey: preset.key,
      shapeKind: preset.shapeKind || null,
      groupId: null,
      x: Math.max(16, Math.round((canvasDimensions.width - preset.width) / 2)),
      y: Math.max(16, Math.round((canvasDimensions.height - preset.height) / 2)),
      width: preset.width,
      height: preset.height,
      rotation: 0,
      locked: false,
      visible: true,
      aspectLocked: preset.key === "shape_circle" || preset.defaultType === "image",
      opacity: 100,
      text: preset.defaultText,
      fontFamily: preset.fontFamily,
      fontSize: preset.fontSize,
      fontWeight: preset.fontWeight,
      fontStyle: "normal",
      textDecoration: "none",
      textAlign: preset.textAlign,
      lineHeight: 1.35,
      letterSpacing: 0,
      textTransform: "none",
      textOutlineWidth: 0,
      textOutlineColor: "#FFFFFF",
      color: preset.color,
      backgroundColor:
        preset.backgroundColor !== undefined
          ? preset.backgroundColor
          : preset.defaultType === "image"
            ? "#EFF6FF"
            : preset.defaultType === "background"
              ? "#F8FAFC"
              : "transparent",
      borderWidth:
        preset.borderWidth !== undefined
          ? preset.borderWidth
          : preset.defaultType === "background" || preset.defaultType === "image"
            ? 1
            : 0,
      borderColor: preset.borderColor || "#BFDBFE",
      borderStyle: "solid",
      borderRadius:
        preset.borderRadius !== undefined
          ? preset.borderRadius
          : preset.defaultType === "image"
            ? 8
            : 0,
      shadow: "none",
      src: null,
      objectFit: "contain",
      cropX: 50,
      cropY: 50,
      cropZoom: 100,
    };

    const next =
      preset.defaultType === "background"
        ? [newElement, ...elements]
        : [...elements, newElement];

    commitElements(next);
    setSelectedIds([id]);
    setActiveTool("select");
  };

  const handleAddCustomPlaceholder = (key) => {
    const id = createUniqueId(`custom-${key}`);
    const width = 280;
    const height = 34;
    const newElement = {
      id,
      name: key.replace(/_/g, " "),
      type: "placeholder",
      componentKey: key,
      shapeKind: null,
      groupId: null,
      x: Math.max(16, Math.round((canvasDimensions.width - width) / 2)),
      y: Math.max(16, Math.round((canvasDimensions.height - height) / 2)),
      width,
      height,
      rotation: 0,
      locked: false,
      visible: true,
      aspectLocked: false,
      opacity: 100,
      text: `{{${key}}}`,
      fontFamily: "var(--font-poppins), system-ui, sans-serif",
      fontSize: 16,
      fontWeight: "600",
      fontStyle: "normal",
      textDecoration: "none",
      textAlign: "center",
      lineHeight: 1.35,
      letterSpacing: 0,
      textTransform: "none",
      textOutlineWidth: 0,
      textOutlineColor: "#FFFFFF",
      color: "#111827",
      backgroundColor: "transparent",
      borderWidth: 0,
      borderColor: "#E5E5E5",
      borderStyle: "solid",
      borderRadius: 0,
      shadow: "none",
      src: null,
      objectFit: "contain",
      cropX: 50,
      cropY: 50,
      cropZoom: 100,
    };

    const nextElements = [...elements, newElement];
    commitElements(nextElements);
    setSelectedIds([id]);

    if (dataset?.headers?.length) {
      setColumnMappings((prev) =>
        suggestColumnMappings(dataset.headers, nextElements, prev)
      );
    }
  };

  const handleUploadImageElement = (imageResult) => {
    const id = createUniqueId("img");
    const natW = imageResult.naturalWidth || 180;
    const natH = imageResult.naturalHeight || 180;
    const maxDim = 220;
    const scale = Math.min(maxDim / natW, maxDim / natH, 1);
    const width = Math.max(40, Math.round(natW * scale));
    const height = Math.max(40, Math.round(natH * scale));

    const newElement = {
      id,
      name: imageResult.name || "Uploaded Image",
      type: "image",
      componentKey: "image",
      shapeKind: null,
      groupId: null,
      x: Math.round((canvasDimensions.width - width) / 2),
      y: Math.round((canvasDimensions.height - height) / 2),
      width,
      height,
      rotation: 0,
      locked: false,
      visible: true,
      aspectLocked: true,
      opacity: 100,
      text: "",
      fontFamily: "var(--font-poppins), system-ui, sans-serif",
      fontSize: 12,
      fontWeight: "500",
      fontStyle: "normal",
      textDecoration: "none",
      textAlign: "center",
      lineHeight: 1.35,
      letterSpacing: 0,
      textTransform: "none",
      textOutlineWidth: 0,
      textOutlineColor: "#FFFFFF",
      color: "#111827",
      backgroundColor: "transparent",
      borderWidth: 0,
      borderColor: "#E5E5E5",
      borderStyle: "solid",
      borderRadius: 0,
      shadow: "none",
      src: imageResult.src,
      objectFit: "contain",
      cropX: 50,
      cropY: 50,
      cropZoom: 100,
    };

    commitElements([...elements, newElement]);
    setSelectedIds([id]);
    setActiveTool("select");
  };

  const handleChangePreset = (presetId) => {
    const preset = CANVAS_PRESETS[presetId];
    setCanvasPreset(presetId);
    if (preset) {
      setCanvasDimensions({ width: preset.width, height: preset.height });
    }
  };

  const handleChangeDimensions = (nextDims) => {
    setCanvasPreset("custom");
    setCanvasDimensions(nextDims);
  };

  const handleMoveLayer = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= elements.length) return;
    const next = [...elements];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    commitElements(next);
  };

  const handleMoveToEdge = (index, edge) => {
    if (index < 0 || index >= elements.length) return;
    const next = [...elements];
    const [moved] = next.splice(index, 1);
    if (edge === "front") {
      next.push(moved);
    } else {
      next.unshift(moved);
    }
    commitElements(next);
  };

  const handleFitToScreen = () => {
    if (typeof window === "undefined") {
      setZoom(0.85);
      return;
    }
    const availableWidth = Math.max(
      320,
      window.innerWidth - (window.innerWidth >= 1024 ? 660 : 64)
    );
    const availableHeight = Math.max(300, window.innerHeight - 190);
    const fitScale = Math.min(
      availableWidth / canvasDimensions.width,
      availableHeight / canvasDimensions.height,
      1.2
    );
    setZoom(Math.max(0.35, Math.min(1.5, Math.round(fitScale * 20) / 20)));
  };

  const selectedElements = elements.filter((el) => selectedIds.includes(el.id));
  const activeRecord =
    dataset && dataset.rows && dataset.rows.length > 0
      ? dataset.rows[
          Math.max(0, Math.min(selectedRecordIndex, dataset.rows.length - 1))
        ]
      : null;

  const rightPanelContent = (
    <>
      {rightTab === "data" && (
        <div className="p-4">
          <DataPanel
            dataset={dataset}
            columnMappings={columnMappings}
            selectedRecordIndex={selectedRecordIndex}
            selectedRowIndices={selectedRowIndices}
            onChangeSelectedRowIndices={setSelectedRowIndices}
            elements={elements}
            editingPlaceholderKey={editingPlaceholderKey}
            onOpenMappingEditor={(key) => {
              setRightTab("data");
              setEditingPlaceholderKey(key);
            }}
            onCloseMappingEditor={() => setEditingPlaceholderKey(null)}
            onAddCustomPlaceholder={handleAddCustomPlaceholder}
            onDatasetLoaded={(nextDataset, nextMappings) => {
              setDataset(nextDataset);
              setColumnMappings(nextMappings);
              setSelectedRecordIndex(0);
            }}
            onUpdateDataset={(nextDataset, nextMappings) => {
              setDataset(nextDataset);
              if (nextMappings !== undefined) {
                setColumnMappings(nextMappings);
              }
            }}
            onRemoveDataset={() => {
              setDataset(null);
              setColumnMappings({});
              setSelectedRecordIndex(0);
              setSelectedRowIndices([]);
              setEditingPlaceholderKey(null);
            }}
            onChangeMappings={setColumnMappings}
            onSelectRecordIndex={setSelectedRecordIndex}
            onUpdateRecordCell={(rowIdx, col, val) => {
              setDataset((prev) => {
                if (!prev) return prev;
                const nextRows = prev.rows.map((r, i) =>
                  i === rowIdx ? { ...r, [col]: val } : r
                );
                return { ...prev, rows: nextRows };
              });
            }}
          />
        </div>
      )}

      {rightTab === "components" && (
        <div className="p-4">
          <ComponentsPanel
            onAddComponent={handleAddComponent}
            onUploadImage={handleUploadImageElement}
          />
        </div>
      )}

      {rightTab === "layers" && (
        <div className="p-4">
          <LayersPanel
            elements={elements}
            selectedIds={selectedIds}
            onSelectIds={setSelectedIds}
            onRename={(id, name) => handleUpdateSingleElement(id, { name })}
            onDuplicate={(id) => handleDuplicateIds([id])}
            onToggleVisibility={(id) => {
              const target = elements.find((el) => el.id === id);
              if (target) {
                handleUpdateSingleElement(id, {
                  visible: target.visible === false,
                });
              }
            }}
            onToggleLock={(id) => {
              const target = elements.find((el) => el.id === id);
              if (target) {
                handleUpdateSingleElement(id, { locked: !target.locked });
              }
            }}
            onDelete={(id) => handleDeleteIds([id])}
            onMoveLayer={handleMoveLayer}
            onMoveToEdge={handleMoveToEdge}
          />
        </div>
      )}
    </>
  );

  return (
    <div className="flex h-screen flex-col bg-[#0A0A0A] text-[#FAFAFA] overflow-hidden">
      <EditorToolbar
        projectName={isWorkspaceReady ? projectName : ""}
        onProjectNameChange={setProjectName}
        activeTool={activeTool}
        onSetTool={setActiveTool}
        onAddQuickText={() => {
          const preset = COMPONENT_PALETTE.find((c) => c.key === "custom_text");
          if (preset) handleAddComponent(preset);
        }}
        onAddQuickShape={(shapeKey) => {
          const preset = COMPONENT_PALETTE.find((c) => c.key === shapeKey);
          if (preset) handleAddComponent(preset);
        }}
        onUploadImage={handleUploadImageElement}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        onUndo={handleUndo}
        onRedo={handleRedo}
        zoom={zoom}
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid((g) => !g)}
        onZoomIn={() => setZoom((z) => Math.min(2, +(z + 0.1).toFixed(2)))}
        onZoomOut={() => setZoom((z) => Math.max(0.25, +(z - 0.1).toFixed(2)))}
        onFitToScreen={handleFitToScreen}
        onOpenPreview={() => setPreviewOpen(true)}
        onSave={handleSave}
        justSaved={justSaved}
        onResetWorkspace={handleResetWorkspace}
        onOpenExport={() => setExportOpen(true)}
        leftPanelOpen={leftPanelOpen}
        rightPanelOpen={rightPanelOpen}
        onToggleLeftPanel={() => {
          setLeftPanelOpen((v) => !v);
          setRightPanelOpen(false);
        }}
        onToggleRightPanel={() => {
          setRightPanelOpen((v) => !v);
          setLeftPanelOpen(false);
        }}
        aiAssistantOpen={aiAssistantOpen}
        onToggleAiAssistant={() => setAiAssistantOpen((v) => !v)}
      />

      {/* Three-panel Workspace */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* LEFT PANEL — Properties Inspector (Desktop) */}
        <aside
          aria-label="Properties Inspector"
          style={{ "--left-panel-width": `${panelWidths.left}px` }}
          className="hidden lg:flex lg:w-[var(--left-panel-width)] lg:flex-col border-r border-[#262626] bg-[#141414] shrink-0"
        >
          <div className="flex h-10 items-center justify-between border-b border-[#262626] bg-[#111111] px-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
              Properties
            </h2>
          </div>
          <ScrollArea className="flex-1">
            {isWorkspaceReady && (
              <PropertiesPanel
                selectedElements={selectedElements}
                canvasDimensions={canvasDimensions}
                canvasPreset={canvasPreset}
                canvasBackground={canvasBackground}
                showGrid={showGrid}
                snapToGrid={snapToGrid}
                onChangePreset={handleChangePreset}
                onChangeDimensions={handleChangeDimensions}
                onChangeCanvasBackground={setCanvasBackground}
                onToggleGrid={() => setShowGrid((g) => !g)}
                onToggleSnap={() => setSnapToGrid((s) => !s)}
                onChangeElement={handleUpdateSingleElement}
                onCommitHistory={handleCommitCurrentHistory}
                onDeleteElements={() => handleDeleteIds(selectedIds)}
                onDuplicateElements={() => handleDuplicateIds(selectedIds)}
                onAlign={(alignment) => {
                  const next = alignElements(
                    elements,
                    selectedIds,
                    alignment,
                    canvasDimensions
                  );
                  commitElements(next);
                }}
                onGroup={handleGroupSelected}
                onUngroup={handleUngroupSelected}
                compact={settings.compactInspector}
              />
            )}
          </ScrollArea>
        </aside>

        <PanelResizeHandle
          side="left"
          value={panelWidths.left}
          min={PANEL_WIDTH_BOUNDS.left.min}
          max={PANEL_WIDTH_BOUNDS.left.max}
          defaultValue={DEFAULT_PANEL_WIDTHS.left}
          label="Resize Properties panel"
          onChange={(w) => setPanelWidths((prev) => ({ ...prev, left: w }))}
          onCommit={(w) =>
            persistPanelWidths({ ...panelWidths, left: w })
          }
        />

        {/* LEFT PANEL DRAWER (Mobile / Tablet Sheet) */}
        <Sheet open={leftPanelOpen} onOpenChange={setLeftPanelOpen}>
          <SheetContent
            side="left"
            showCloseButton={false}
            className="w-80 max-w-[88vw] p-0 bg-[#141414] border-r border-[#262626] flex flex-col gap-0 lg:hidden"
          >
            <SheetTitle className="sr-only">Properties Panel</SheetTitle>
            <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#262626] bg-[#111111] px-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
                Properties
              </span>
              <button
                type="button"
                onClick={() => setLeftPanelOpen(false)}
                className="inline-flex h-7 w-7 items-center justify-center rounded text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] cursor-pointer"
                aria-label="Close properties panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ScrollArea className="flex-1">
              <PropertiesPanel
                selectedElements={selectedElements}
                canvasDimensions={canvasDimensions}
                canvasPreset={canvasPreset}
                canvasBackground={canvasBackground}
                showGrid={showGrid}
                snapToGrid={snapToGrid}
                onChangePreset={handleChangePreset}
                onChangeDimensions={handleChangeDimensions}
                onChangeCanvasBackground={setCanvasBackground}
                onToggleGrid={() => setShowGrid((g) => !g)}
                onToggleSnap={() => setSnapToGrid((s) => !s)}
                onChangeElement={handleUpdateSingleElement}
                onCommitHistory={handleCommitCurrentHistory}
                onDeleteElements={() => handleDeleteIds(selectedIds)}
                onDuplicateElements={() => handleDuplicateIds(selectedIds)}
                onAlign={(alignment) => {
                  const next = alignElements(
                    elements,
                    selectedIds,
                    alignment,
                    canvasDimensions
                  );
                  commitElements(next);
                }}
                onGroup={handleGroupSelected}
                onUngroup={handleUngroupSelected}
                compact={settings.compactInspector}
              />
            </ScrollArea>
          </SheetContent>
        </Sheet>

        {/* CENTER PANEL — Dark Workspace + Light White Certificate Canvas */}
        {isWorkspaceReady ? (
          <CertificateCanvas
            elements={elements}
            selectedIds={selectedIds}
            canvasDimensions={canvasDimensions}
            canvasPreset={canvasPreset}
            canvasBackground={canvasBackground}
            zoom={zoom}
            showGrid={showGrid}
            snapToGrid={snapToGrid}
            activeTool={activeTool}
            showPlaceholderBadges={settings.showPlaceholderBadges}
            activeRecord={activeRecord}
            columnMappings={columnMappings}
            headers={dataset?.headers || []}
            onClickUnresolved={(key) => {
              setRightTab("data");
              setEditingPlaceholderKey(key);
            }}
            editingId={editingId}
            onStartInlineEdit={(id) => setEditingId(id)}
            onFinishInlineEdit={(latestElements) => {
              setEditingId(null);
              commitElements(latestElements);
            }}
            onSelectIds={setSelectedIds}
            onBatchUpdateElements={handleBatchUpdateElements}
            onCommitSnapshot={commitElements}
            onChangePreset={handleChangePreset}
            onToggleGrid={() => setShowGrid((g) => !g)}
            onToggleSnap={() => setSnapToGrid((s) => !s)}
            onSetTool={setActiveTool}
            onZoomIn={() => setZoom((z) => Math.min(2, +(z + 0.1).toFixed(2)))}
            onZoomOut={() => setZoom((z) => Math.max(0.25, +(z - 0.1).toFixed(2)))}
            onZoomActual={() => setZoom(1)}
            onFitToScreen={handleFitToScreen}
            restoredScroll={restoredScroll}
            onScrollPositionChange={setCanvasScroll}
          />
        ) : (
          <section
            aria-label="Certificate Canvas Workspace"
            className="relative flex flex-1 flex-col min-w-0 overflow-hidden editor-workspace-grid"
          />
        )}

        <PanelResizeHandle
          side="right"
          value={panelWidths.right}
          min={PANEL_WIDTH_BOUNDS.right.min}
          max={PANEL_WIDTH_BOUNDS.right.max}
          defaultValue={DEFAULT_PANEL_WIDTHS.right}
          label="Resize Data, Components and Layers panel"
          onChange={(w) => setPanelWidths((prev) => ({ ...prev, right: w }))}
          onCommit={(w) =>
            persistPanelWidths({ ...panelWidths, right: w })
          }
        />

        {/* RIGHT PANEL — Data, Components & Layers (Desktop) */}
        <aside
          aria-label="Data, Components and Layers"
          style={{ "--right-panel-width": `${panelWidths.right}px` }}
          className="hidden lg:flex lg:w-[var(--right-panel-width)] lg:flex-col border-l border-border bg-card shrink-0"
        >
          <div className="flex h-10 items-center justify-between border-b border-border bg-background/60 px-3">
            <Tabs value={rightTab} onValueChange={setRightTab} className="w-full">
              <TabsList className="w-full">
                <TabsTrigger value="data" className="flex-1 text-[11px] gap-1">
                  <span>Data</span>
                  {dataset?.rows?.length > 0 && (
                    <Badge
                      variant="secondary"
                      className="px-1 py-0 text-[10px] tabular-nums bg-primary/20 text-[#A5B4FC]"
                    >
                      {dataset.rows.length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="components" className="flex-1 text-[11px]">
                  Components
                </TabsTrigger>
                <TabsTrigger value="layers" className="flex-1 text-[11px]">
                  Layers
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <ScrollArea className="flex-1">
            {isWorkspaceReady ? rightPanelContent : null}
          </ScrollArea>
        </aside>

        {/* RIGHT PANEL DRAWER (Mobile / Tablet Sheet) */}
        <Sheet open={rightPanelOpen} onOpenChange={setRightPanelOpen}>
          <SheetContent
            side="right"
            showCloseButton={false}
            className="w-80 max-w-[90vw] p-0 bg-[#141414] border-l border-[#262626] flex flex-col gap-0 lg:hidden"
          >
            <SheetTitle className="sr-only">
              Data, Components, and Layers Panel
            </SheetTitle>
            <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#262626] bg-[#111111] px-3">
              <Tabs
                value={rightTab}
                onValueChange={setRightTab}
                className="flex-1 mr-2"
              >
                <TabsList className="w-full h-7 bg-[#1A1A1A]">
                  <TabsTrigger value="data" className="flex-1 text-[11px] gap-1">
                    <span>Data</span>
                    {dataset && (
                      <Badge
                        variant="secondary"
                        className="h-4 px-1 text-[10px] font-mono bg-[#4F46E5]/20 text-[#818CF8]"
                      >
                        {dataset.rows.length}
                      </Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="components" className="flex-1 text-[11px]">
                    Components
                  </TabsTrigger>
                  <TabsTrigger value="layers" className="flex-1 text-[11px]">
                    Layers
                  </TabsTrigger>
                </TabsList>
              </Tabs>
              <button
                type="button"
                onClick={() => setRightPanelOpen(false)}
                className="inline-flex h-7 w-7 items-center justify-center rounded text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] cursor-pointer"
                aria-label="Close right panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ScrollArea className="flex-1">
              {rightPanelContent}
            </ScrollArea>
          </SheetContent>
        </Sheet>

        {/* AI DESIGN ASSISTANT PANEL */}
        {aiAssistantOpen && isWorkspaceReady && (
          <>
            <PanelResizeHandle
              side="right"
              value={panelWidths.ai}
              min={PANEL_WIDTH_BOUNDS.ai.min}
              max={PANEL_WIDTH_BOUNDS.ai.max}
              defaultValue={DEFAULT_PANEL_WIDTHS.ai}
              label="Resize AI Design Assistant panel"
              onChange={(w) => setPanelWidths((prev) => ({ ...prev, ai: w }))}
              onCommit={(w) =>
                persistPanelWidths({ ...panelWidths, ai: w })
              }
            />
            <div className="fixed inset-0 top-14 z-40 flex justify-end lg:static lg:inset-auto lg:z-20">
              <div
                className="flex-1 bg-black/60 lg:hidden"
                onClick={() => setAiAssistantOpen(false)}
                aria-hidden="true"
              />
              <AiDesignAssistantPanel
                open={aiAssistantOpen}
                width={panelWidths.ai}
                onClose={() => setAiAssistantOpen(false)}
              elements={elements}
              canvasDimensions={canvasDimensions}
              canvasBackground={canvasBackground}
              activeRecord={activeRecord}
              columnMappings={columnMappings}
              headers={dataset?.headers || []}
              hasAppliedAiDesign={Boolean(aiBackupState) || elements.some((el) => el.isAiGenerated)}
              onApplyDesign={(payload) => {
                if (!aiBackupState) {
                  setAiBackupState({
                    elements: structuredClone(elements),
                    canvasBackground,
                  });
                }
                if (payload?.kind === "structured" && Array.isArray(payload.elements)) {
                  if (payload.canvasBackground) {
                    setCanvasBackground(payload.canvasBackground);
                  }
                  commitElements(payload.elements);
                } else if (payload?.imageDataUrl) {
                  const next = applyAiBackgroundToElements(
                    elements,
                    payload.imageDataUrl,
                    canvasDimensions
                  );
                  commitElements(next);
                }
              }}
              onDiscardApplied={() => {
                if (aiBackupState) {
                  setCanvasBackground(aiBackupState.canvasBackground);
                  commitElements(aiBackupState.elements);
                  setAiBackupState(null);
                } else {
                  const next = elements.filter((el) => !el.isAiGenerated);
                  commitElements(next);
                }
              }}
            />
            </div>
          </>
        )}
      </div>

      {/* Preview & Export Modals */}
      <PreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        projectName={projectName}
        elements={elements}
        canvasDimensions={canvasDimensions}
        canvasBackground={canvasBackground}
        dataset={dataset}
        columnMappings={columnMappings}
        selectedRecordIndex={selectedRecordIndex}
        onSelectRecordIndex={setSelectedRecordIndex}
      />

      <ExportModal
        key={exportOpen ? "export-open" : "export-closed"}
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        projectName={projectName}
        canvasDimensions={canvasDimensions}
        canvasBackground={canvasBackground}
        elements={elements}
        dataset={dataset}
        columnMappings={columnMappings}
        selectedRecordIndex={selectedRecordIndex}
        selectedRowIndices={selectedRowIndices}
        onOpenMappingEditor={(key) => {
          setRightTab("data");
          setEditingPlaceholderKey(key);
        }}
      />
    </div>
  );
}
