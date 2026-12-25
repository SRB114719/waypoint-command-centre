import { useEffect, useState, type FormEvent } from "react";
import { AsciiHeaderStrip } from "../components/AsciiHeaderStrip";
import { CheckIcon, PowerIcon, VolumeIcon } from "../components/Icons";
import { ReticlePanel } from "../components/ReticlePanel";
import {
  usePreferences,
  type ReducedMotionOverride,
  type RenderMode,
} from "../contexts/PreferencesContext";
import { useSound } from "../contexts/SoundContext";
import { useWorkspace } from "../contexts/WorkspaceContext";

interface SystemSettingsViewProps {
  onReplayBoot: () => void;
}

export function SystemSettingsView({ onReplayBoot }: SystemSettingsViewProps) {
  const { profile, updateProfile } = useWorkspace();
  const {
    preferences,
    systemReducedMotion,
    effectiveReducedMotion,
    updatePreferences,
    resetPreferences,
  } = usePreferences();
  const { play } = useSound();

  const [callsign, setCallsign] = useState(profile?.callsign ?? "Commander");
  const [roleTitle, setRoleTitle] = useState(profile?.role_title ?? "Mission Control");
  const [saving, setSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setCallsign(profile.callsign);
    setRoleTitle(profile.role_title);
  }, [profile]);

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const c = callsign.trim();
    const r = roleTitle.trim();
    if (!c || !r) {
      setProfileError("Callsign and role title are required.");
      return;
    }
    setSaving(true);
    setProfileError(null);
    setProfileNotice(null);
    try {
      await updateProfile({ callsign: c, role_title: r });
      setProfileNotice("Commander identity saved to backend.");
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Failed to update profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <ReticlePanel variant="holographic" accent="violet" className="p-5 sm:p-6">
        <AsciiHeaderStrip
          code="SEC-09"
          label="SYSTEM SETTINGS"
          status="CALIBRATION"
          accent="violet"
          className="mb-3"
        />
        <h2 className="font-display text-2xl font-semibold text-primary">
          System Settings
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Configure local commander identity (persisted on backend) and spacecraft OS
          audio, motion, rendering fallback, boot sequence, and companion preferences.
        </p>
      </ReticlePanel>

      <div className="grid gap-5 lg:grid-cols-2">
        <ReticlePanel variant="telemetry" accent="cyan" className="p-5">
          <div className="mb-3 border-b border-hairline pb-2 font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-cyan">
            Commander Identity // PATCH /api/v1/profile
          </div>
          <form onSubmit={handleSaveProfile} className="space-y-3" noValidate>
            <div>
              <label
                htmlFor="settings-callsign"
                className="font-mono-tabular mb-1 block text-[10px] uppercase tracking-[0.14em] text-muted"
              >
                Callsign
              </label>
              <input
                id="settings-callsign"
                type="text"
                value={callsign}
                onChange={(e) => setCallsign(e.target.value)}
                maxLength={100}
                className="cmd-input"
              />
            </div>
            <div>
              <label
                htmlFor="settings-role"
                className="font-mono-tabular mb-1 block text-[10px] uppercase tracking-[0.14em] text-muted"
              >
                Role Title
              </label>
              <input
                id="settings-role"
                type="text"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                maxLength={120}
                className="cmd-input"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span
                role={profileError ? "alert" : undefined}
                className={`font-mono-tabular text-[11px] ${
                  profileError ? "text-lavender" : "text-cyan"
                }`}
              >
                {profileError ?? profileNotice}
              </span>
              <button
                type="submit"
                disabled={saving}
                className="cmd-btn cmd-btn-primary"
              >
                <CheckIcon className="h-3.5 w-3.5" />
                <span>{saving ? "Saving..." : "Save Identity"}</span>
              </button>
            </div>
          </form>
        </ReticlePanel>

        <ReticlePanel variant="telemetry" accent="violet" className="p-5">
          <div className="mb-3 border-b border-hairline pb-2 font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-lavender">
            Audio &amp; Motion
          </div>
          <div className="space-y-4">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-primary">Sound SFX</div>
                <div className="font-mono-tabular text-[10px] text-muted">
                  Synthesized Web Audio micro-tones
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.soundEnabled}
                onChange={(e) =>
                  updatePreferences({ soundEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-cyan"
              />
            </label>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-mono-tabular text-[10px] uppercase tracking-[0.12em]">
                <span className="text-muted">SFX Volume</span>
                <span className="text-cyan">
                  {Math.round(preferences.soundVolume * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={preferences.soundVolume}
                  onChange={(e) =>
                    updatePreferences({
                      soundVolume: Number.parseFloat(e.target.value),
                    })
                  }
                  className="h-1.5 flex-1 cursor-pointer accent-cyan"
                />
                <button
                  type="button"
                  onClick={() => play("complete")}
                  className="cmd-btn cmd-btn-ghost"
                >
                  <VolumeIcon className="h-3.5 w-3.5" />
                  <span>Test</span>
                </button>
              </div>
            </div>

            <div>
              <div className="font-mono-tabular mb-1.5 text-[10px] uppercase tracking-[0.14em] text-muted">
                Motion Preference (System: {systemReducedMotion ? "Reduce" : "Normal"} ·
                Effective: {effectiveReducedMotion ? "Reduce" : "Normal"})
              </div>
              <div className="flex flex-wrap gap-2">
                {(["system", "reduce", "normal"] as ReducedMotionOverride[]).map(
                  (mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        updatePreferences({ reducedMotionOverride: mode });
                        play("click");
                      }}
                      className={`cmd-btn ${
                        preferences.reducedMotionOverride === mode
                          ? "cmd-btn-cyan"
                          : "cmd-btn-ghost"
                      }`}
                    >
                      {mode}
                    </button>
                  ),
                )}
              </div>
            </div>
          </div>
        </ReticlePanel>
      </div>

      <ReticlePanel variant="inset" className="p-5">
        <div className="mb-3 border-b border-hairline pb-2 font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-muted">
          Display, Boot Sequence &amp; Ship Companion
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          <div>
            <div className="font-mono-tabular mb-1.5 text-[10px] uppercase tracking-[0.14em] text-muted">
              Render Mode (Phase 7 Ready)
            </div>
            <div className="flex flex-wrap gap-2">
              {(["auto", "3d", "2d"] as RenderMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    updatePreferences({ renderMode: mode });
                    play("click");
                  }}
                  className={`cmd-btn ${
                    preferences.renderMode === mode
                      ? "cmd-btn-cyan"
                      : "cmd-btn-ghost"
                  }`}
                >
                  {mode === "2d" ? "2D Fallback" : mode}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-sm text-primary">
              <span>Boot sequence on startup</span>
              <input
                type="checkbox"
                checked={preferences.bootSequenceEnabled}
                onChange={(e) =>
                  updatePreferences({ bootSequenceEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-cyan"
              />
            </label>
            <button
              type="button"
              onClick={onReplayBoot}
              className="cmd-btn cmd-btn-ghost"
            >
              <PowerIcon className="h-3.5 w-3.5" />
              <span>Replay Boot Now</span>
            </button>
          </div>

          <div className="space-y-2.5">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-sm text-primary">
              <span>Ship Companion widget</span>
              <input
                type="checkbox"
                checked={preferences.companionEnabled}
                onChange={(e) =>
                  updatePreferences({ companionEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-cyan"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                resetPreferences();
                play("click");
              }}
              className="cmd-btn cmd-btn-ghost"
            >
              Reset Local Preferences
            </button>
          </div>
        </div>
      </ReticlePanel>
    </div>
  );
}
