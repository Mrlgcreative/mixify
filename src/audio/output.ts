import { engine } from "./engine";

export interface AudioOutputDevice {
  deviceId: string;
  label: string;
}

const STORAGE_KEY = "mixify.outputDeviceId";

/** Périphériques de sortie audio du navigateur (casque Bluetooth, haut-parleurs…). */
export async function listAudioOutputs(): Promise<AudioOutputDevice[]> {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  try {
    const all = await navigator.mediaDevices.enumerateDevices();
    const outputs = all.filter((device) => device.kind === "audiooutput");
    // Sans autorisation micro, le navigateur ne livre pas les libellés : on
    // déduplique et on numérote, jamais d'invite micro pour une liste.
    const seen = new Set<string>();
    return outputs
      .filter((device) => {
        if (seen.has(device.deviceId)) return false;
        seen.add(device.deviceId);
        return true;
      })
      .map((device, index) => ({
        deviceId: device.deviceId,
        label: device.label || `Sortie audio ${index + 1}`,
      }));
  } catch {
    return [];
  }
}

export function getStoredOutputDeviceId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Applique la sortie choisie au moteur et la mémorise pour la session suivante. */
export async function selectAudioOutput(deviceId: string | null): Promise<void> {
  await engine.setOutput(deviceId);
  try {
    if (deviceId) localStorage.setItem(STORAGE_KEY, deviceId);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* stockage indisponible : la sortie reste appliquée pour cette session */
  }
}
