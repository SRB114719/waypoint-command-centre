export interface HealthResponse {
  status: string;
  service: string;
  version: string;
}

export interface ProfileSummary {
  user_id: string;
  total_xp: number;
  level: number;
  current_streak: number;
  completed_missions: number;
  total_missions: number;
}

export interface Project {
  id: number;
  user_id: string;
  slug: string;
  name: string;
  subtitle: string;
  status: string;
  progress_pct: number;
  created_at: string;
  updated_at: string;
}

export type ProjectStatus = "active" | "paused" | "completed" | "archived";

export interface ProjectUpdatePayload {
  status?: ProjectStatus;
  progress_pct?: number;
}

export type MissionPriority = "low" | "medium" | "high" | "critical";

export interface Mission {
  id: number;
  user_id: string;
  project_id: number | null;
  title: string;
  category: string;
  priority: string;
  xp_reward: number;
  status: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MissionCreatePayload {
  title: string;
  project_id?: number | null;
  category?: string;
  priority?: MissionPriority;
  xp_reward?: number;
}

export interface MissionUpdatePayload {
  title?: string;
  project_id?: number | null;
  category?: string;
  priority?: MissionPriority;
  xp_reward?: number;
}

export interface MissionCompleteResponse {
  mission: Mission;
  already_awarded: boolean;
  xp_delta: number;
  total_xp: number;
  level: number;
}

export interface MissionFilters {
  status?: string;
  projectId?: number | null;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

function parseErrorDetail(body: unknown, fallback: string): string {
  if (typeof body !== "object" || body === null || !("detail" in body)) {
    return fallback;
  }

  const detail = (body as { detail: unknown }).detail;
  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const messages = detail
      .map((item) => {
        if (typeof item !== "object" || item === null) return null;
        const msg = "msg" in item && typeof item.msg === "string" ? item.msg : null;
        const loc =
          "loc" in item && Array.isArray(item.loc)
            ? item.loc
                .filter((segment: unknown) => segment !== "body")
                .map(String)
                .join(".")
            : null;
        if (msg && loc) return `${loc}: ${msg}`;
        return msg;
      })
      .filter((entry): entry is string => Boolean(entry));
    if (messages.length > 0) {
      return messages.join(" | ");
    }
  }

  return fallback;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errorBody: unknown = await response.json();
      message = parseErrorDetail(errorBody, message);
    } catch {
      // Keep status fallback when response is not JSON.
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/api/v1/health");
}

export async function fetchProfile(): Promise<ProfileSummary> {
  return requestJson<ProfileSummary>("/api/v1/profile");
}

export async function fetchProjects(): Promise<Project[]> {
  return requestJson<Project[]>("/api/v1/projects");
}

export async function updateProject(
  projectId: number,
  payload: ProjectUpdatePayload,
): Promise<Project> {
  return requestJson<Project>(`/api/v1/projects/${projectId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function fetchMissions(filters?: MissionFilters): Promise<Mission[]> {
  const params = new URLSearchParams();
  if (filters?.status && filters.status !== "all") {
    params.set("status", filters.status);
  }
  if (typeof filters?.projectId === "number") {
    params.set("project_id", String(filters.projectId));
  }

  const query = params.toString();
  return requestJson<Mission[]>(`/api/v1/missions${query ? `?${query}` : ""}`);
}

export async function createMission(payload: MissionCreatePayload): Promise<Mission> {
  return requestJson<Mission>("/api/v1/missions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateMission(
  missionId: number,
  payload: MissionUpdatePayload,
): Promise<Mission> {
  return requestJson<Mission>(`/api/v1/missions/${missionId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteMission(missionId: number): Promise<void> {
  return requestJson<void>(`/api/v1/missions/${missionId}`, {
    method: "DELETE",
  });
}

export async function completeMission(missionId: number): Promise<MissionCompleteResponse> {
  return requestJson<MissionCompleteResponse>(`/api/v1/missions/${missionId}/complete`, {
    method: "POST",
  });
}
