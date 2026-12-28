import { RoomVolumeStub } from "../kit/RoomVolumeStub";
import type { RoomComponentProps } from "./roomRegistry";

/**
 * Lightweight default room module adapter wrapping `RoomVolumeStub`.
 *
 * Keeps interaction handlers enabled strictly for the active room so outgoing
 * rooms during a transition cannot trigger navigation, console focus, or sound.
 * Never disposes shared vessel materials on unmount.
 */
export default function StubRoomModule({
  roomId,
  isActive,
  onSelectEdge,
  onSelectConsole,
}: RoomComponentProps) {
  return (
    <RoomVolumeStub
      roomId={roomId}
      onSelectEdge={isActive ? onSelectEdge : undefined}
      onSelectConsole={isActive ? onSelectConsole : undefined}
    />
  );
}
