import { useMemo, useState } from "react";
import { AsciiHeaderStrip } from "../components/AsciiHeaderStrip";
import { RefreshIcon } from "../components/Icons";
import { ReticlePanel } from "../components/ReticlePanel";
import { usePreferences } from "../contexts/PreferencesContext";
import { useWorkspace } from "../contexts/WorkspaceContext";

function detectWebGL(): { webgl2: boolean; webgl1: boolean } {
  if (typeof document === "undefined") return { webgl2: false, webgl1: false };
  const probe = (contextId: "webgl2" | "webgl"): boolean => {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext(contextId) as
        | WebGLRenderingContext
        | WebGL2RenderingContext
        | null;
      if (!gl) return false;
      const ext = gl.getExtension("WEBGL_lose_context");
      ext?.loseContext();
      return true;
    } catch {
      return false;
    }
  };
  return { webgl2: probe("webgl2"), webgl1: probe("webgl") };
}

export function SystemDiagnosticsView() {
  const { diagnostics, linkState, refreshDiagnostics } = useWorkspace();
  const { preferences, systemReducedMotion, effectiveReducedMotion } =
    usePreferences();
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [probing, setProbing] = useState(false);

  const webgl = useMemo(() => detectWebGL(), []);
  const audioSupported =
    typeof window !== "undefined" &&
    Boolean(
      window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext,
    );

  const handleProbe = async () => {
    setProbing(true);
    try {
      const ms = await refreshDiagnostics();
      setLatencyMs(ms);
    } finally {
      setProbing(false);
    }
  };

  const tableEntries = diagnostics ? Object.entries(diagnostics.table_counts) : [];

  return (
    <div className="space-y-5">
      <ReticlePanel variant="holographic" accent="cyan" className="p-5 sm:p-6">
        <AsciiHeaderStrip
          code="SEC-08"
          label="SYSTEM DIAGNOSTICS"
          status={linkState.toUpperCase()}
          accent="cyan"
          className="mb-3"
        />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-primary">
              System Diagnostics
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted">
              Live API latency probe, database dialect and Alembic migration revision,
              table row counts, and client rendering capability checks.
            </p>
          </div>
          <button
            type="button"
            disabled={probing}
            onClick={() => {
              void handleProbe();
            }}
            className="cmd-btn cmd-btn-cyan"
          >
            <RefreshIcon className="h-3.5 w-3.5" />
            <span>{probing ? "Probing..." : "Run Probe"}</span>
          </button>
        </div>
      </ReticlePanel>

      <div className="grid gap-5 lg:grid-cols-2">
        <ReticlePanel variant="telemetry" scanlines className="p-5">
          <div className="mb-3 border-b border-hairline pb-2 font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-cyan">
            Backend Telemetry // GET /api/v1/diagnostics
          </div>
          <dl className="space-y-2.5 font-mono-tabular text-xs">
            <div className="flex items-center justify-between border-b border-hairline/60 pb-2">
              <dt className="text-muted">SERVICE STATUS</dt>
              <dd className={linkState === "online" ? "text-cyan" : "text-lavender"}>
                {diagnostics?.status.toUpperCase() ?? linkState.toUpperCase()}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-hairline/60 pb-2">
              <dt className="text-muted">VERSION</dt>
              <dd className="text-primary">{diagnostics?.version ?? "—"}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-hairline/60 pb-2">
              <dt className="text-muted">ENVIRONMENT</dt>
              <dd className="text-primary uppercase">{diagnostics?.app_env ?? "—"}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-hairline/60 pb-2">
              <dt className="text-muted">DB DIALECT</dt>
              <dd className="text-cyan uppercase">{diagnostics?.db_dialect ?? "—"}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-hairline/60 pb-2">
              <dt className="text-muted">ALEMBIC REVISION</dt>
              <dd className="text-lavender">{diagnostics?.alembic_revision ?? "—"}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted">ROUND-TRIP LATENCY</dt>
              <dd className="text-primary">
                {latencyMs !== null ? `${latencyMs} ms` : "Run probe"}
              </dd>
            </div>
          </dl>
        </ReticlePanel>

        <ReticlePanel variant="telemetry" accent="lavender" scanlines className="p-5">
          <div className="mb-3 border-b border-hairline pb-2 font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-lavender">
            Client Capabilities
          </div>
          <dl className="space-y-2.5 font-mono-tabular text-xs">
            <div className="flex items-center justify-between border-b border-hairline/60 pb-2">
              <dt className="text-muted">WEBGL 2.0</dt>
              <dd className={webgl.webgl2 ? "text-cyan" : "text-lavender"}>
                {webgl.webgl2 ? "AVAILABLE" : "UNAVAILABLE"}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-hairline/60 pb-2">
              <dt className="text-muted">WEBGL 1.0</dt>
              <dd className={webgl.webgl1 ? "text-cyan" : "text-muted"}>
                {webgl.webgl1 ? "AVAILABLE" : "UNAVAILABLE"}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-hairline/60 pb-2">
              <dt className="text-muted">WEB AUDIO API</dt>
              <dd className={audioSupported ? "text-cyan" : "text-muted"}>
                {audioSupported ? "SUPPORTED" : "UNSUPPORTED"}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-hairline/60 pb-2">
              <dt className="text-muted">RENDER MODE PREF</dt>
              <dd className="text-primary uppercase">{preferences.renderMode}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-hairline/60 pb-2">
              <dt className="text-muted">REDUCED MOTION</dt>
              <dd className={effectiveReducedMotion ? "text-lavender" : "text-cyan"}>
                {effectiveReducedMotion ? "ACTIVE" : "OFF"} (SYS:{" "}
                {systemReducedMotion ? "YES" : "NO"})
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted">VIEWPORT</dt>
              <dd className="text-primary">
                {typeof window !== "undefined"
                  ? `${window.innerWidth} × ${window.innerHeight}`
                  : "—"}
              </dd>
            </div>
          </dl>
        </ReticlePanel>
      </div>

      <ReticlePanel variant="inset" className="p-5">
        <div className="mb-3 border-b border-hairline pb-2 font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-muted">
          Database Table Counts
        </div>
        {tableEntries.length === 0 ? (
          <p className="font-mono-tabular text-xs text-muted">
            Diagnostics data unavailable.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {tableEntries.map(([name, count]) => (
              <div
                key={name}
                className="rounded-[3px] border border-hairline bg-panel/70 px-3.5 py-2.5"
              >
                <div className="font-mono-tabular truncate text-[10px] uppercase tracking-[0.12em] text-muted">
                  {name}
                </div>
                <div className="font-mono-tabular mt-1 text-xl font-semibold text-primary">
                  {count}
                </div>
              </div>
            ))}
          </div>
        )}
      </ReticlePanel>
    </div>
  );
}
