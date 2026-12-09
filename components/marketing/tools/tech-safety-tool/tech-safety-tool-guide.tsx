"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { ALL_DEVICES, type DeviceId, type ParentPhone, DEVICE_PANELS } from "@/lib/tools/tech-safety-tool-data";
import { ParentPhonePicker } from "./parent-phone-picker";
import { DevicePickerGrid } from "./device-picker-grid";
import { DevicePanel } from "./device-panel";
import { WifiPanel } from "./wifi-panel";
import { WorkaroundsList } from "./workarounds-list";
import { ChecklistSection } from "./checklist-section";
import { ConsequenceFramework } from "./consequence-framework";
import { CollapsibleSection } from "./collapsible-section";

const STAGES = ["Pick devices", "Lock them down", "Know the workarounds", "Checklist"];

function ProgressStrip({ activeIndex }: { activeIndex: number }) {
  return (
    <div className="mb-8 flex flex-wrap gap-2 print:hidden">
      {STAGES.map((stage, i) => (
        <div
          key={stage}
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-xs font-semibold",
            i === activeIndex
              ? "border-primary bg-accent text-primary"
              : i < activeIndex
                ? "border-border bg-muted text-muted-foreground"
                : "border-border text-muted-foreground",
          )}
        >
          {i + 1}. {stage}
        </div>
      ))}
    </div>
  );
}

export function TechSafetyToolGuide() {
  const [parentPhone, setParentPhone] = useState<ParentPhone | null>(null);
  const [selected, setSelected] = useState<Set<DeviceId>>(new Set());

  const toggleDevice = (device: DeviceId) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(device)) next.delete(device);
      else next.add(device);
      return next;
    });
  };

  const selectAll = () => setSelected(new Set(ALL_DEVICES));
  const clearAll = () => setSelected(new Set());

  const selectedDevices = ALL_DEVICES.filter((id) => selected.has(id));
  const hasDevices = selectedDevices.length > 0;

  return (
    <div>
      <ProgressStrip activeIndex={hasDevices ? 1 : 0} />

      <div className="mb-6 rounded-r-lg border-l-4 border-primary bg-card px-5 py-4 print:hidden">
        <p className="font-subtitle text-sm italic leading-relaxed text-muted-foreground">
          A note from me: this tool isn&apos;t meant to take technology away from your kid. It&apos;s
          meant to give <em>you</em> &mdash; the parent &mdash; real control over how access to
          technology gets used, so you can use it as a tool to curb behavior you don&apos;t want to
          see. Please don&apos;t abuse that control to isolate or over-restrict your child. The goal
          is structure, not punishment.
        </p>
        <p className="mt-2 text-xs text-muted-foreground/70">
          &mdash; Bobby{" "}
          <span className="italic">(placeholder copy — swap in your exact wording)</span>
        </p>
      </div>

      <div className="print:hidden">
        <h1 className="mb-3 font-heading text-xl font-bold text-foreground">
          Which devices does your child use?
        </h1>
        <p className="mb-4 text-sm text-muted-foreground">
          Pick one or more — your setup guide appears below, built just for your family.
        </p>
        <DevicePickerGrid
          selected={selected}
          onToggle={toggleDevice}
          onSelectAll={selectAll}
          onClearAll={clearAll}
        />

        <div className="mt-5 flex items-center gap-3">
          <p className="shrink-0 text-xs font-semibold text-muted-foreground">
            Quick optional question — which phone do <em>you</em> use?
          </p>
          <ParentPhonePicker value={parentPhone} onChange={setParentPhone} compact />
        </div>
      </div>

      {hasDevices && (
        <div className="mt-6">
          <ConsequenceFramework />
        </div>
      )}

      {!hasDevices && (
        <div className="mt-6 rounded-2xl border-2 border-dashed border-border bg-card px-8 py-12 text-center print:hidden">
          <div className="mb-3 text-4xl">☝️</div>
          <p className="text-base text-muted-foreground">
            Select your child&apos;s devices above — your personalized setup guide (and a quick
            consequences &amp; rewards primer) appears here. The Wi-Fi/Router section is always
            included once you do.
          </p>
        </div>
      )}

      {hasDevices && (
        <div className="mt-6 flex flex-col gap-5">
          <h2 className="font-heading text-lg font-bold text-foreground">Your Device Setup Guide</h2>
          {selectedDevices.map((id) => (
            <DevicePanel key={id} panel={DEVICE_PANELS[id]} parentPhone={parentPhone} />
          ))}
          <WifiPanel />
        </div>
      )}

      {hasDevices && (
        <CollapsibleSection
          icon="3"
          title="Know Their Workarounds"
          subtitle="Tailored to your selected devices — close these gaps before they happen"
          teaser="Tailored to your selected devices — close these gaps before they happen"
          className="bg-violet-700"
        >
          <WorkaroundsList selected={selected} />
        </CollapsibleSection>
      )}

      {hasDevices && (
        <CollapsibleSection
          icon="4"
          title="Your Setup Checklist"
          subtitle="Run through once, check quarterly"
          teaser="Run through once, check quarterly"
          className="bg-primary"
        >
          <ChecklistSection selected={selected} />
        </CollapsibleSection>
      )}
    </div>
  );
}
