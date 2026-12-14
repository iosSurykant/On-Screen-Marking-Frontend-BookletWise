// src/views/auth/DeviceBlocked.jsx
// Full-screen page shown when the backend answers 403 DEVICE_NOT_ALLOWED
// (device MAC not registered / IP outside the allowed range / outside the organisation's network).
import { ShieldAlert, RefreshCw } from "lucide-react";

const REASONS = {
  OUTSIDE_NETWORK: "This software can be used only inside the organisation's network.",
  EXTERNAL_ACCESS:
    "This software works only inside the office network. Opening it through a tunnel / public link is not allowed.",
  IP_NOT_ALLOWED: "Your IP address is not in the allowed range.",
  MAC_NOT_ALLOWED: "Your computer is not registered for this software.",
  MAC_UNKNOWN:
    "Your computer could not be identified. It must be connected to the same network as the server.",
};

export default function DeviceBlocked({ info = {} }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6 dark:bg-navy-900">
      <div className="w-full max-w-md rounded-xl bg-white p-8 text-center shadow dark:bg-navy-700 dark:text-white">
        <ShieldAlert className="mx-auto mb-4 h-14 w-14 text-red-600" />
        <h1 className="mb-2 text-xl font-bold">You do not have permission</h1>
        <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
          Your system does not have permission to use the Digital Evaluation
          software. Please contact your administrator and share the details
          below.
        </p>
        {REASONS[info.reason] && (
          <p className="mb-4 text-sm font-semibold">{REASONS[info.reason]}</p>
        )}
        <div className="mb-5 rounded bg-gray-100 p-3 text-left font-mono text-sm dark:bg-navy-800">
          <div>IP : {info.ip || "-"}</div>
          <div>MAC: {info.mac || "not detected"}</div>
        </div>
        <button
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-2 rounded bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <RefreshCw size={16} /> Try again
        </button>
      </div>
    </div>
  );
}
