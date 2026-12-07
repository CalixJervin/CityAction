import { useMemo } from "react";

const DEVICE_ID_KEY = "tuguegarao_civic_device_id_v1";

function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `dev-${crypto.randomUUID()}`
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return "dev-ephemeral-citizen";
  }
}

export function useDeviceId(): string {
  return useMemo(() => getOrCreateDeviceId(), []);
}
