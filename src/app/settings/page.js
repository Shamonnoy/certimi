"use client";

import { useState } from "react";
import {
  Award,
  Check,
  Code2,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import Button from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { useSettingsStore } from "@/lib/projectsStore";

function ToggleSwitch({ id, checked, onChange, label, description }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <div>
        <label
          htmlFor={id}
          className="text-sm font-medium text-[#FAFAFA] cursor-pointer"
        >
          {label}
        </label>
        {description && (
          <p className="mt-0.5 text-xs text-[#A3A3A3]">{description}</p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] ${
          checked
            ? "bg-[#4F46E5] border-[#4F46E5]"
            : "bg-[#1A1A1A] border-[#262626]"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
            checked ? "translate-x-4.5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const { settings, updateSettings, resetSettings } = useSettingsStore();
  const [savedNotice, setSavedNotice] = useState(false);

  const handleUpdate = (patch) => {
    updateSettings(patch);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <AppLayout
      title="Settings"
      subtitle="Manage application preferences, default canvas dimensions, and project information"
      headerAction={
        <div className="flex items-center gap-2">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#4F46E5]/15 px-2.5 py-1 text-xs font-medium text-[#818CF8]">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Saved
            </span>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              resetSettings();
              setSavedNotice(true);
              window.setTimeout(() => setSavedNotice(false), 1800);
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Defaults</span>
          </Button>
        </div>
      }
    >
      <div className="max-w-3xl space-y-6">
        {/* General Settings */}
        <Card>
          <CardHeader>
            <CardTitle>General Settings</CardTitle>
            <CardDescription>
              Default issuer metadata and local workspace behavior.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="org-name"
                  className="block text-xs font-medium text-[#A3A3A3]"
                >
                  Default Organization Name
                </label>
                <input
                  id="org-name"
                  type="text"
                  value={settings.organizationName}
                  onChange={(e) =>
                    handleUpdate({ organizationName: e.target.value })
                  }
                  className="mt-1.5 h-9 w-full rounded-lg border border-[#262626] bg-[#0A0A0A] px-3 text-sm text-[#FAFAFA] focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="date-format"
                  className="block text-xs font-medium text-[#A3A3A3]"
                >
                  Default Date Format
                </label>
                <select
                  id="date-format"
                  value={settings.defaultDateFormat}
                  onChange={(e) =>
                    handleUpdate({ defaultDateFormat: e.target.value })
                  }
                  className="mt-1.5 h-9 w-full rounded-lg border border-[#262626] bg-[#0A0A0A] px-3 text-sm text-[#FAFAFA] focus:border-[#4F46E5] focus:outline-none"
                >
                  <option value="MMMM D, YYYY">December 9, 2026</option>
                  <option value="YYYY-MM-DD">2026-12-09 (ISO)</option>
                  <option value="DD/MM/YYYY">09/12/2026</option>
                  <option value="MMM D, YYYY">Dec 9, 2026</option>
                </select>
              </div>
            </div>

            <div className="border-t border-[#262626] pt-2">
              <ToggleSwitch
                id="auto-save-toggle"
                checked={settings.autoSaveDrafts}
                onChange={(val) => handleUpdate({ autoSaveDrafts: val })}
                label="Keep local workspace drafts"
                description="Store recent editor preferences and project metadata locally in your browser."
              />
            </div>
          </CardContent>
        </Card>

        {/* Appearance Preferences */}
        <Card>
          <CardHeader>
            <CardTitle>Appearance Preferences</CardTitle>
            <CardDescription>
              Customize the certificate editor workspace and visual guides.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-[#262626]">
            <ToggleSwitch
              id="grid-default-toggle"
              checked={settings.showGridByDefault}
              onChange={(val) => handleUpdate({ showGridByDefault: val })}
              label="Show alignment grid by default"
              description="Display the subtle 24px alignment grid on the white certificate canvas when opening the editor."
            />
            <ToggleSwitch
              id="placeholder-badges-toggle"
              checked={settings.showPlaceholderBadges}
              onChange={(val) => handleUpdate({ showPlaceholderBadges: val })}
              label="Highlight dynamic placeholders"
              description="Show a subtle blue indicator behind tokens like {{full_name}} while designing."
            />
            <ToggleSwitch
              id="compact-inspector-toggle"
              checked={settings.compactInspector}
              onChange={(val) => handleUpdate({ compactInspector: val })}
              label="Compact properties inspector"
              description="Use tighter vertical spacing inside the left properties panel."
            />
          </CardContent>
        </Card>

        {/* Default Certificate Dimensions */}
        <Card>
          <CardHeader>
            <CardTitle>Default Certificate Dimensions</CardTitle>
            <CardDescription>
              Applied when starting a new blank certificate in the editor.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="default-orientation"
                  className="block text-xs font-medium text-[#A3A3A3]"
                >
                  Default Orientation
                </label>
                <select
                  id="default-orientation"
                  value={settings.defaultOrientation}
                  onChange={(e) =>
                    handleUpdate({ defaultOrientation: e.target.value })
                  }
                  className="mt-1.5 h-9 w-full rounded-lg border border-[#262626] bg-[#0A0A0A] px-3 text-sm text-[#FAFAFA] focus:border-[#4F46E5] focus:outline-none"
                >
                  <option value="landscape">Landscape (842 × 595 px)</option>
                  <option value="portrait">Portrait (595 × 842 px)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="default-paper"
                  className="block text-xs font-medium text-[#A3A3A3]"
                >
                  Standard Paper Format
                </label>
                <select
                  id="default-paper"
                  value={settings.defaultPaperSize}
                  onChange={(e) =>
                    handleUpdate({ defaultPaperSize: e.target.value })
                  }
                  className="mt-1.5 h-9 w-full rounded-lg border border-[#262626] bg-[#0A0A0A] px-3 text-sm text-[#FAFAFA] focus:border-[#4F46E5] focus:outline-none"
                >
                  <option value="A4">A4 (297 × 210 mm)</option>
                  <option value="Letter">US Letter (11 × 8.5 in)</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* About & Open Source */}
        <Card>
          <CardHeader>
            <CardTitle>About CerTimi</CardTitle>
            <CardDescription>
              Open-source, privacy-friendly bulk certificate generation.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#262626] bg-[#1A1A1A] text-[#FAFAFA]">
                <Award className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-[#FAFAFA]">
                    CerTimi
                  </p>
                  <span className="rounded-md bg-[#1A1A1A] border border-[#262626] px-2 py-0.5 font-mono text-[11px] text-[#A3A3A3] tabular-nums">
                    v0.1.0
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#A3A3A3] leading-relaxed">
                  Local certificate studio. Runs in your browser so participant
                  lists, templates, and exported PDF/PNG credentials stay on
                  your machine.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-3 border-t border-[#262626]">
              <div className="flex items-start gap-2.5 rounded-lg bg-[#1A1A1A] border border-[#262626] p-3">
                <ShieldCheck
                  className="h-4 w-4 text-[#A3A3A3] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-medium text-[#FAFAFA]">
                    MIT Open Source License
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#A3A3A3]">
                    Free for educators, communities, and open-source events.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-lg bg-[#1A1A1A] border border-[#262626] p-3">
                <Code2
                  className="h-4 w-4 text-[#A3A3A3] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#FAFAFA]">
                    Source Repository
                  </p>
                  <a
                    href="https://github.com/certimi/certimi"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#818CF8] hover:underline"
                  >
                    <span>github.com/certimi/certimi</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
