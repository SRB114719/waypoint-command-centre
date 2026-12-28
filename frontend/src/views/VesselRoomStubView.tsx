import { Navigate, useParams } from "react-router-dom";
import { ReticlePanel } from "../components/ReticlePanel";
import { useSound } from "../contexts/SoundContext";
import {
  getDeck,
  getEdgesForRoom,
  getRoom,
  isDeckId,
  isValidRoomId,
  useSpatialNavigation,
  useSpatialSnapshot,
} from "../spatial";

export function VesselRoomStubView() {
  const { roomId } = useParams<{ roomId: string }>();
  const { play } = useSound();
  const { navigateToRoom } = useSpatialNavigation();
  const snapshot = useSpatialSnapshot();

  if (!roomId || !isValidRoomId(roomId)) {
    return <Navigate to="/" replace />;
  }

  const room = getRoom(roomId);

  if (room.primaryRoute !== null) {
    return <Navigate to={room.primaryRoute} replace />;
  }

  const deck = isDeckId(room.deckId) ? getDeck(room.deckId) : null;
  const edges = getEdgesForRoom(room.id);

  return (
    <div className="space-y-4">
      <ReticlePanel variant="inset" accent="muted" className="p-5 sm:p-6">
        <div className="font-mono-tabular flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.16em] text-muted">
          <span>
            {deck ? `${deck.code} — ${deck.name}` : "VESSEL ZONE"} // {room.code}
          </span>
          <span>
            {snapshot.transitionStatus === "transitioning"
              ? `TRANSIT · ${snapshot.transitionEdgeKind ?? "DIRECT"}`
              : `LINKED · ${snapshot.activeRoomId}`}
          </span>
        </div>

        <h2 className="font-display mt-2 text-2xl font-semibold text-primary">
          {room.name}
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">{room.summary}</p>
        <p className="font-mono-tabular mt-3 text-[11px] text-muted/80">
          Architectural staging locator for Stage 3+ environments. Use the spatial
          connections below to navigate across the five-deck vessel graph.
        </p>

        {deck && deck.spineHubRoomId !== room.id && (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => {
                play("nav");
                navigateToRoom(deck.spineHubRoomId, { mode: "cinematic" });
              }}
              className="cmd-btn cmd-btn-cyan"
            >
              Return to {getRoom(deck.spineHubRoomId).name}
            </button>
          </div>
        )}
      </ReticlePanel>

      <ReticlePanel variant="telemetry" accent="muted" className="p-5">
        <div className="font-mono-tabular mb-3 border-b border-hairline pb-2 text-[10px] uppercase tracking-[0.16em] text-muted">
          Connected Passages ({edges.length})
        </div>
        <div className="flex flex-wrap gap-2">
          {edges.map((edge) => {
            const targetId = edge.from === room.id ? edge.to : edge.from;
            const targetRoom = getRoom(targetId);
            return (
              <button
                key={edge.id}
                type="button"
                onClick={() => {
                  play("nav");
                  navigateToRoom(targetId, {
                    mode: "cinematic",
                    edgeKind: edge.kind,
                  });
                }}
                className="cmd-btn cmd-btn-ghost"
                title={edge.label}
              >
                <span className="text-muted/80">{targetRoom.code}</span>
                <span>{targetRoom.name}</span>
                <span className="text-cyan/75">· {edge.kind}</span>
              </button>
            );
          })}
        </div>
      </ReticlePanel>
    </div>
  );
}
