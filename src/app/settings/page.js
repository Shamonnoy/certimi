"use client";

import {
  Award,
  Code2,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import AppLayout from "@/components/layout/AppLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { useSettingsStore } from "@/lib/projectsStore";

function ToggleSwitch({ id, checked, onChange, label, description }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <div>
        <Label
          htmlFor={id}
          className="text-sm font-medium text-foreground cursor-pointer"
        >
          {label}
        </Label>
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
      />
    </div>
  );
}

export default function SettingsPage() {
  const { settings, updateSettings, resetSettings } = useSettingsStore();

  const handleUpdate = (patch) => {
    updateSettings(patch);
    toast.success("Settings saved");
  };

  return (
    <AppLayout
      title="Settings"
      subtitle="Manage application preferences, default canvas dimensions, and project information"
      headerAction={
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            resetSettings();
            toast.success("Settings reset to defaults");
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Reset Defaults</span>
          <span className="sm:hidden">Reset</span>
        </Button>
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
              <div className="space-y-1.5">
                <Label htmlFor="org-name">Default Organization Name</Label>
                <Input
                  id="org-name"
                  type="text"
                  value={settings.organizationName}
                  onChange={(e) =>
                    handleUpdate({ organizationName: e.target.value })
                  }
                  className="h-9 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="date-format">Default Date Format</Label>
                <Select
                  value={settings.defaultDateFormat}
                  onValueChange={(val) =>
                    handleUpdate({ defaultDateFormat: val })
                  }
                >
                  <SelectTrigger id="date-format" className="h-9 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MMMM D, YYYY">December 9, 2026</SelectItem>
                    <SelectItem value="YYYY-MM-DD">2026-12-09 (ISO)</SelectItem>
                    <SelectItem value="DD/MM/YYYY">09/12/2026</SelectItem>
                    <SelectItem value="MMM D, YYYY">Dec 9, 2026</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />
            <ToggleSwitch
              id="auto-save-toggle"
              checked={settings.autoSaveDrafts}
              onChange={(val) => handleUpdate({ autoSaveDrafts: val })}
              label="Keep local workspace drafts"
              description="Store recent editor preferences and project metadata locally in your browser."
            />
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
              <div className="space-y-1.5">
                <Label htmlFor="default-orientation">Default Orientation</Label>
                <Select
                  value={settings.defaultOrientation}
                  onValueChange={(val) =>
                    handleUpdate({ defaultOrientation: val })
                  }
                >
                  <SelectTrigger id="default-orientation" className="h-9 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="landscape">Landscape (842 × 595 px)</SelectItem>
                    <SelectItem value="portrait">Portrait (595 × 842 px)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="default-paper">Standard Paper Format</Label>
                <Select
                  value={settings.defaultPaperSize}
                  onValueChange={(val) =>
                    handleUpdate({ defaultPaperSize: val })
                  }
                >
                  <SelectTrigger id="default-paper" className="h-9 w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A4">A4 (297 × 210 mm)</SelectItem>
                    <SelectItem value="Letter">US Letter (11 × 8.5 in)</SelectItem>
                  </SelectContent>
                </Select>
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
                  <Badge variant="secondary" className="font-mono tabular-nums">
                    v0.1.0
                  </Badge>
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
                    href="https://github.com/shamonnoy/certimi"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#818CF8] hover:underline"
                  >
                    <span>github.com/shamonnoy/certimi</span>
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
