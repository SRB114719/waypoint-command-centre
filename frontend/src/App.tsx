import { useEffect, useState } from "react";
import { fetchHealth, type HealthResponse } from "./lib/api";

type LinkState = "checking" | "online" | "offline";

function App() {
  const [linkState, setLinkState] = useState<LinkState>("checking");
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    let active = true;

    fetchHealth()
      .then((data) => {
        if (!active) return;
        setHealth(data);
        setLinkState("online");
      })
      .catch(() => {
        if (!active) return;
        setLinkState("offline");
      });

    return () => {
      active = false;
    };
  }, []);

  const statusColor =
    linkState === "online"
      ? "text-cyan"
      : linkState === "offline"
        ? "text-lavender"
        : "text-muted";

  return (
    <div className="min-h-screen bg-space text-primary">
      <header className="border-b border-[rgba(137,146,181,0.16)] bg-navy">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-baseline gap-3">
            <h1 className="text-lg font-semibold tracking-wider text-primary">
              WAYPOINT
            </h1>
            <span className="font-mono-tabular text-xs uppercase tracking-[0.18em] text-muted">
              Personal Command Centre // M1
            </span>
          </div>
          <div className="font-mono-tabular flex items-center gap-2 text-xs uppercase tracking-[0.14em]">
            <span className="text-muted">SYS:</span>
            <span className={statusColor}>{linkState}</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
        <section className="reticle-panel p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(137,146,181,0.16)] pb-3">
            <h2 className="text-base font-semibold uppercase tracking-[0.08em] text-primary">
              Command Terminal
            </h2>
            <span className="font-mono-tabular text-xs text-muted">
              NODE-ID: LOCAL-01
            </span>
          </div>

          <p className="max-w-2xl text-sm leading-relaxed text-muted">
            Minimal M1 scaffold online. Frontend telemetry connects to the
            authoritative FastAPI service backed by SQLAlchemy ORM with portable
            SQLite/PostgreSQL schema migrations.
          </p>
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          <section className="reticle-panel p-5">
            <div className="mb-3 font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-cyan">
              API Telemetry
            </div>
            <dl className="font-mono-tabular space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-[rgba(137,146,181,0.12)] pb-1.5">
                <dt className="text-muted">ENDPOINT</dt>
                <dd className="text-primary">/api/v1/health</dd>
              </div>
              <div className="flex items-center justify-between border-b border-[rgba(137,146,181,0.12)] pb-1.5">
                <dt className="text-muted">STATUS</dt>
                <dd className={statusColor}>
                  {health ? health.status.toUpperCase() : linkState.toUpperCase()}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">VERSION</dt>
                <dd className="text-primary">{health?.version ?? "—"}</dd>
              </div>
            </dl>
          </section>

          <section className="reticle-panel p-5">
            <div className="mb-3 font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-lavender">
              M1 Parameters
            </div>
            <dl className="font-mono-tabular space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-[rgba(137,146,181,0.12)] pb-1.5">
                <dt className="text-muted">PROFILE</dt>
                <dd className="text-primary">SINGLE-USER LOCAL</dd>
              </div>
              <div className="flex items-center justify-between border-b border-[rgba(137,146,181,0.12)] pb-1.5">
                <dt className="text-muted">XP AUTHORITY</dt>
                <dd className="text-primary">BACKEND-ONLY</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">PERSISTENCE</dt>
                <dd className="text-primary">SQLALCHEMY / ALEMBIC</dd>
              </div>
            </dl>
          </section>
        </div>
      </main>
    </div>
  );
}

export default App;
