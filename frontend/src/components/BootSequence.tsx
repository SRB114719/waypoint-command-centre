import { useEffect, useState } from "react";
import type { LinkState } from "../contexts/WorkspaceContext";
import { AsciiHeaderStrip } from "./AsciiHeaderStrip";
import { ReticlePanel } from "./ReticlePanel";

interface BootStage {
  code: string;
  label: string;
  detail: string;
}

const BOOT_STAGES: ReadonlyArray<BootStage> = [
  {
    code: "01",
    label: "DEEP SPACE SIGNAL",
    detail: "Acquiring local carrier frequency...",
  },
  {
    code: "02",
    label: "POWER INITIALIZATION",
    detail: "Charging primary telemetry bus & reticle rails...",
  },
  {
    code: "03",
    label: "CORE DIAGNOSTICS",
    detail: "Checking FastAPI uplink & authoritative XP ledger...",
  },
  {
    code: "04",
    label: "STATION WIREFRAME SCAN",
    detail: "Calibrating orbital ring geometry...",
  },
  {
    code: "05",
    label: "DOCKING COMPLETE",
    detail: "Locking 9-sector navigation matrix...",
  },
  {
    code: "06",
    label: "SYSTEM ONLINE",
    detail: "Transferring control to Command Deck.",
  },
];

interface BootSequenceProps {
  active: boolean;
  condensed: boolean;
  reducedMotion: boolean;
  linkState: LinkState;
  onComplete: () => void;
}

export function BootSequence({
  active,
  condensed,
  reducedMotion,
  linkState,
  onComplete,
}: BootSequenceProps) {
  const [stageIndex, setStageIndex] = useState(
    reducedMotion ? BOOT_STAGES.length - 1 : 0,
  );

  useEffect(() => {
    if (!active) return;
    if (reducedMotion) {
      setStageIndex(BOOT_STAGES.length - 1);
      return;
    }

    setStageIndex(0);
    const stepMs = condensed ? 220 : 620;
    const holdMs = condensed ? 220 : 480;

    let current = 0;
    const timers: number[] = [];

    const advance = () => {
      if (current < BOOT_STAGES.length - 1) {
        current += 1;
        setStageIndex(current);
        timers.push(window.setTimeout(advance, stepMs));
      } else {
        timers.push(window.setTimeout(onComplete, holdMs));
      }
    };

    timers.push(window.setTimeout(advance, stepMs));

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [active, condensed, reducedMotion, onComplete]);

  useEffect(() => {
    if (!active) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onComplete();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [active, onComplete]);

  if (!active) return null;

  const progressPct = Math.round(((stageIndex + 1) / BOOT_STAGES.length) * 100);
  const currentStage = BOOT_STAGES[stageIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="WAYPOINT Boot Sequence"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-space/95 p-4 backdrop-blur-sm"
    >
      <div className="space-grid-bg pointer-events-none absolute inset-0 opacity-60" />

      <ReticlePanel
        variant="telemetry"
        accent="cyan"
        scanlines
        className="relative w-full max-w-2xl overflow-hidden p-5 sm:p-7"
      >
        {!reducedMotion && (
          <div
            aria-hidden="true"
            className="boot-scanline pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-cyan/10 to-transparent"
          />
        )}

        <AsciiHeaderStrip
          code="SYS-BOOT"
          label="WAYPOINT OS"
          status={condensed ? "FAST INIT" : "COLD START"}
          accent="cyan"
          className="mb-4"
        />

        <div className="grid gap-6 sm:grid-cols-12">
          <div className="flex flex-col items-center justify-center rounded-[3px] border border-hairline bg-navy/80 p-4 sm:col-span-5">
            <svg
              viewBox="0 0 180 180"
              className="h-36 w-36 sm:h-40 sm:w-40"
              aria-hidden="true"
            >
              <g fill="none" stroke="rgba(137,146,181,0.2)" strokeWidth="1">
                <circle cx="90" cy="90" r="76" strokeDasharray="3 5" />
                <circle cx="90" cy="90" r="56" />
                <ellipse cx="90" cy="90" rx="68" ry="26" transform="rotate(-18 90 90)" />
                <line x1="12" y1="90" x2="168" y2="90" strokeOpacity="0.45" />
                <line x1="90" y1="12" x2="90" y2="168" strokeOpacity="0.45" />
              </g>
              <g
                fill="none"
                stroke="#65DDF5"
                strokeWidth="1.2"
                opacity={stageIndex >= 3 ? 0.9 : 0.35}
              >
                <polygon points="90,54 118,72 118,108 90,126 62,108 62,72" />
                <circle cx="90" cy="90" r="14" />
              </g>
              <circle
                cx="90"
                cy="90"
                r="4"
                fill={stageIndex >= 5 ? "#65DDF5" : "#9166F5"}
              />
              {stageIndex >= 4 && (
                <circle
                  cx="148"
                  cy="68"
                  r="4"
                  fill="#B28AFF"
                />
              )}
            </svg>
            <div className="font-mono-tabular mt-2 text-[10px] uppercase tracking-[0.16em] text-muted">
              STATION // SEC-01
            </div>
            <div className="font-mono-tabular mt-1 text-[10px] uppercase tracking-[0.12em]">
              <span className="text-muted">UPLINK: </span>
              <span
                className={
                  linkState === "online"
                    ? "text-cyan"
                    : linkState === "offline"
                      ? "text-lavender"
                      : "text-muted"
                }
              >
                {linkState}
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between sm:col-span-7">
            <div>
              <h2 className="font-display text-lg font-semibold tracking-[0.08em] text-primary">
                WAYPOINT
                <span className="font-mono-tabular ml-2 text-xs font-normal text-cyan">
                  // INITIALIZING
                </span>
              </h2>
              <p className="font-mono-tabular mt-1 text-[11px] text-muted">
                {currentStage.detail}
              </p>

              <ul className="mt-4 space-y-1.5 font-mono-tabular text-[11px]">
                {BOOT_STAGES.map((stage, idx) => {
                  const done = idx < stageIndex || (reducedMotion && idx === stageIndex);
                  const activeStage = idx === stageIndex && !reducedMotion;
                  return (
                    <li
                      key={stage.code}
                      className={`flex items-center justify-between gap-2 rounded-[2px] px-2 py-1 ${
                        activeStage
                          ? "border border-cyan/35 bg-cyan/10 text-cyan"
                          : done
                            ? "text-primary/85"
                            : "text-muted/45"
                      }`}
                    >
                      <span>
                        <span className="mr-2 text-muted/70">{stage.code}</span>
                        {stage.label}
                      </span>
                      <span className="text-[10px] uppercase">
                        {done ? "OK" : activeStage ? "..." : "--"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="mt-5 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-muted">
                  <span>BOOT PROGRESS</span>
                  <span className="text-cyan">{progressPct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-[2px] border border-hairline bg-navy">
                  <div
                    className="h-full bg-cyan transition-[width] duration-200"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-muted">
                  PRESS ESC TO BYPASS
                </span>
                <button
                  type="button"
                  onClick={onComplete}
                  className="cmd-btn cmd-btn-cyan"
                >
                  {reducedMotion ? "Enter Deck [ESC]" : "Skip [ESC]"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </ReticlePanel>
    </div>
  );
}
