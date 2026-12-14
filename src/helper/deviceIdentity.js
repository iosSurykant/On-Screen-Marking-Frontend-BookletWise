// src/helper/deviceIdentity.js
// Asks the device agent running on THIS computer for its IP and MAC address(es).
// Returns { ip, macs } or null when the agent is not running / not reachable.
const AGENT_URL = process.env.REACT_APP_DEVICE_AGENT_URL || "http://127.0.0.1:47800/identity";

// The agent is OPTIONAL. The backend reads IP + MAC itself (ARP table) for devices on the same LAN.
// Turn the agent on only if some devices are on another router / subnet:  REACT_APP_USE_DEVICE_AGENT=true
export async function getLocalIdentity(timeoutMs = 1500) {
  if (process.env.REACT_APP_USE_DEVICE_AGENT !== "true") return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(AGENT_URL, { signal: ctrl.signal, cache: "no-store" });
    if (!res.ok) return null;
    const { ip, macs } = await res.json();
    return { ip: ip || null, macs: Array.isArray(macs) ? macs : [] };
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
