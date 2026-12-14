// src/views/admin/accessControl/AccessControl.jsx
import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  Trash2,
  Upload,
  Download,
  Plus,
  ShieldCheck,
  Network,
  Cpu,
  RefreshCw,
  Check,
  Layers,
  Globe,
} from "lucide-react";

// URL of the mos-access-backend service (falls back to the main API if it is the same server)
export const ACCESS_URL =
  process.env.REACT_APP_ACCESS_URL || process.env.REACT_APP_API_URL;

const api = () =>
  axios.create({
    baseURL: `${ACCESS_URL}/api/access`,
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  });

const MODES = [
  {
    id: "off",
    title: "Open",
    icon: ShieldCheck,
    text: "Any device can open the software.",
  },
  {
    id: "mac",
    title: "MAC address",
    icon: Cpu,
    text: "Only devices whose MAC is in the list can open it.",
  },
  {
    id: "ip",
    title: "IP / Network",
    icon: Network,
    text: "Only devices inside the allowed IP / network can open it.",
  },
  {
    id: "either",
    title: "MAC or IP",
    icon: Layers,
    text: "A listed MAC address OR a listed IP / network is enough.",
  },
];

const card = "rounded-xl bg-white p-5 shadow dark:bg-navy-700 dark:text-white";
const btn =
  "inline-flex items-center gap-2 rounded bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50";
const input =
  "rounded border border-gray-300 px-3 py-2 text-sm dark:bg-navy-800 dark:border-navy-600";

export default function AccessControl() {
  const [data, setData] = useState({
    policy: { mode: "off", ipRules: [] },
    devices: [],
    me: {},
  });
  const [blocked, setBlocked] = useState([]);
  const [mac, setMac] = useState("");
  const [label, setLabel] = useState("");
  const [bulk, setBulk] = useState("");
  const [ip, setIp] = useState("");
  const [ipLabel, setIpLabel] = useState("");
  const [result, setResult] = useState(null); // result of CSV / paste-many
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api().get("/");
      setData(data);
    } catch (e) {
      toast.error(
        e?.response?.data?.message || "Failed to load access settings"
      );
    }
  }, []);

  const loadBlocked = useCallback(async () => {
    try {
      const { data } = await api().get("/attempts");
      setBlocked(data.devices || []);
    } catch (_) {
      /* silent: it refreshes by itself */
    }
  }, []);

  useEffect(() => {
    load();
    loadBlocked();
  }, [load, loadBlocked]);
  useEffect(() => {
    // devices that were refused show up here within seconds
    const t = setInterval(loadBlocked, 8000);
    return () => clearInterval(t);
  }, [loadBlocked]);

  const run = async (fn, okMsg) => {
    setBusy(true);
    try {
      const r = await fn();
      if (okMsg) toast.success(okMsg);
      await Promise.all([load(), loadBlocked()]);
      return r;
    } catch (e) {
      toast.error(e?.response?.data?.message || "Request failed");
    } finally {
      setBusy(false);
    }
  };

  const changeLanOnly = (lanOnly) =>
    run(
      () => api().put("/lan-only", { lanOnly }),
      lanOnly ? "Internet access blocked" : "Internet access allowed"
    );
  const allowIp = (d) =>
    run(
      () => api().post("/ip-rules", { value: d.ip, label: "Allowed from blocked list" }),
      `${d.ip} allowed`
    );
  const changeMode = (mode) =>
    run(() => api().put("/mode", { mode }), "Access mode updated");
  const addMac = (e) => {
    e.preventDefault();
    run(async () => {
      await api().post("/devices", { mac, label });
      setMac("");
      setLabel("");
    }, "Device added");
  };
  const addMyDevice = () =>
    run(
      () => api().post("/devices", { mac: data.me.mac, label: "Admin PC" }),
      "Your device added"
    );
  const allow = (d) =>
    run(
      () =>
        api().post("/devices", {
          mac: d.mac,
          label: `Allowed from blocked list (${d.ip})`,
        }),
      `${d.mac} allowed`
    );
  const toggle = (d) =>
    run(() => api().put(`/devices/${d._id}`, { active: !d.active }));
  const remove = (d) =>
    window.confirm(`Remove ${d.mac}?`) &&
    run(() => api().delete(`/devices/${d._id}`), "Removed");
  const addIp = (e) => {
    e.preventDefault();
    run(async () => {
      await api().post("/ip-rules", { value: ip, label: ipLabel });
      setIp("");
      setIpLabel("");
    }, "IP rule added");
  };
  const removeIp = (r) =>
    run(() => api().delete(`/ip-rules/${r._id}`), "Removed");

  const addBulk = (e) => {
    e.preventDefault();
    run(async () => {
      const { data } = await api().post("/devices/bulk", { text: bulk });
      setResult(data);
      setBulk("");
    }, "MAC ids processed");
  };

  const uploadCsv = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    run(async () => {
      const { data } = await api().post("/devices/csv", fd);
      setResult(data);
    }, "CSV processed");
    e.target.value = "";
  };

  const downloadTemplate = async () => {
    const { data: csv } = await api().get("/devices/template", {
      responseType: "blob",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(csv);
    a.download = "allowed_macs_template.csv";
    a.click();
  };

  const { mode, ipRules } = data.policy;

  return (
    <div className="mx-4 mt-8 space-y-6 md:mx-10">
      <h1 className="text-2xl font-bold text-navy-700 dark:text-white">
        Device Access Control
      </h1>

      {/* 1. Mode */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {MODES.map((m) => (
          <button
            key={m.id}
            disabled={busy}
            onClick={() => mode !== m.id && changeMode(m.id)}
            className={`${card} border-2 text-left ${
              mode === m.id ? "border-indigo-600" : "border-transparent"
            }`}
          >
            <m.icon className="mb-2 h-6 w-6 text-indigo-600" />
            <div className="font-semibold">
              {m.title}{" "}
              {mode === m.id && (
                <span className="ml-1 text-xs text-green-600">● active</span>
              )}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300">
              {m.text}
            </div>
          </button>
        ))}
      </div>

      {/* Internet switch: works on top of every mode */}
      {/* <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex items-start gap-3">
          <Globe className="mt-0.5 h-6 w-6 text-indigo-600" />
          <div>
            <div className="font-semibold">Block internet access</div>
            <div className="text-sm text-gray-600 dark:text-gray-300">
              Only devices inside the private network (192.168.x.x, 10.x.x.x,
              172.16–31.x.x) can open the software. Anyone coming from the
              public internet is refused, whatever the mode above is.
            </div>
          </div>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={!!data.policy.lanOnly}
            disabled={busy}
            onChange={(e) => changeLanOnly(e.target.checked)}
          />
          {data.policy.lanOnly ? "On" : "Off"}
        </label>
      </div>

      <div className={`${card} text-sm`}>
        Your current device — IP: <b>{data.me.ip || "?"}</b> · MAC:{" "}
        <b>{data.me.mac || "not detectable (different network / proxy)"}</b>
        {data.me.mac && !data.devices.some((d) => d.mac === data.me.mac) && (
          <button
            className="ml-3 text-indigo-600 underline"
            onClick={addMyDevice}
          >
            Add my device to MAC list
          </button>
        )}
      </div> */}

      {/* 2. Devices that tried to open the project and were refused */}
      {(mode !== "off" || data.policy.lanOnly) && (
        <div className={card}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              Blocked devices ({blocked.length})
            </h2>
            <button
              className="text-indigo-600"
              title="Refresh"
              onClick={loadBlocked}
            >
              <RefreshCw size={16} />
            </button>
          </div>
          <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
            Devices that tried to open the software and were refused. Click
            Allow to add the device (MAC) or its IP address to the allowed
            list.
          </p>
          <ul className="divide-y text-sm dark:divide-navy-600">
            {blocked.map((d) => (
              <li
                key={d.mac || d.ip}
                className="flex items-center justify-between py-2"
              >
                <span>
                  <span className="font-mono">
                    {d.mac || "MAC not detected"}
                  </span>
                  <span className="ml-2 text-gray-500">
                    {d.ip} · {d.hits}× ·{" "}
                    {d.reason === "OUTSIDE_NETWORK" ? "internet · " : ""}
                    {new Date(d.lastSeen).toLocaleTimeString()}
                  </span>
                </span>
                <span className="flex gap-4">
                  {d.mac && mode !== "ip" && (
                    <button
                      disabled={busy}
                      className="inline-flex items-center gap-1 text-green-600"
                      onClick={() => allow(d)}
                    >
                      <Check size={16} /> Allow MAC
                    </button>
                  )}
                  {(mode === "ip" || mode === "either") &&
                    d.reason !== "OUTSIDE_NETWORK" && (
                      <button
                        disabled={busy}
                        className="inline-flex items-center gap-1 text-green-600"
                        onClick={() => allowIp(d)}
                      >
                        <Check size={16} /> Allow IP
                      </button>
                    )}
                </span>
              </li>
            ))}
            {!blocked.length && (
              <li className="py-3 text-center text-gray-500">
                No blocked attempts yet
              </li>
            )}
          </ul>
        </div>
      )}

      {/* 3. MAC list */}
      <div className={card}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">
            Allowed MAC addresses ({data.devices.length})
          </h2>
          <div className="flex gap-2">
            <button className={btn} onClick={downloadTemplate}>
              <Download size={16} /> CSV template
            </button>
            <button
              className={btn}
              onClick={() => fileRef.current?.click()}
              disabled={busy}
            >
              <Upload size={16} /> Upload CSV
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv"
              hidden
              onChange={uploadCsv}
            />
          </div>
        </div>

        <form onSubmit={addMac} className="mb-4 flex flex-wrap gap-2">
          <input
            className={input}
            placeholder="AA:BB:CC:DD:EE:FF"
            value={mac}
            onChange={(e) => setMac(e.target.value)}
            required
          />
          <input
            className={input}
            placeholder="Label (optional)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <button className={btn} disabled={busy}>
            <Plus size={16} /> Add
          </button>
        </form>

        <form onSubmit={addBulk} className="mb-4">
          <textarea
            className={`${input} w-full font-mono`}
            rows={4}
            value={bulk}
            onChange={(e) => setBulk(e.target.value)}
            placeholder={
              "Paste many MAC ids — one per line (optional label after a comma)\nAA:BB:CC:DD:EE:01, Lab-1 PC-01\nAA-BB-CC-DD-EE-02"
            }
          />
          <button className={`${btn} mt-2`} disabled={busy || !bulk.trim()}>
            <Plus size={16} /> Add all
          </button>
        </form>

        {result && (
          <div className="mb-4 rounded bg-indigo-50 p-3 text-sm dark:bg-navy-800">
            Added <b>{result.inserted}</b>, already existed{" "}
            <b>{result.skippedExisting}</b>, rejected{" "}
            <b>{result.invalid.length}</b>
            {result.invalid.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-red-600">
                {result.invalid.slice(0, 20).map((r, i) => (
                  <li key={i}>
                    Line {r.line}: {r.value || "(empty)"} — {r.reason}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left uppercase text-gray-600 dark:text-gray-300">
              <th className="py-2">MAC</th>
              <th>Label</th>
              <th>Source</th>
              <th>Active</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.devices.map((d) => (
              <tr key={d._id} className="border-t dark:border-navy-600">
                <td className="py-2 font-mono">{d.mac}</td>
                <td>{d.label}</td>
                <td>{d.source}</td>
                <td>
                  <input
                    type="checkbox"
                    checked={d.active}
                    onChange={() => toggle(d)}
                  />
                </td>
                <td className="text-right">
                  <button onClick={() => remove(d)} className="text-red-600">
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {!data.devices.length && (
              <tr>
                <td colSpan={5} className="py-4 text-center text-gray-500">
                  No devices yet
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* 4. IP rules */}
      <div className={card}>
        <h2 className="mb-1 text-lg font-semibold">Allowed IP / network</h2>
        <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
          Single IP <code>192.168.1.25</code> · network{" "}
          <code>192.168.1.0/24</code> · range{" "}
          <code>192.168.1.10-192.168.1.50</code>
        </p>
        <form onSubmit={addIp} className="mb-4 flex flex-wrap gap-2">
          <input
            className={input}
            placeholder="192.168.1.0/24"
            value={ip}
            onChange={(e) => setIp(e.target.value)}
            required
          />
          <input
            className={input}
            placeholder="Label (optional)"
            value={ipLabel}
            onChange={(e) => setIpLabel(e.target.value)}
          />
          <button className={btn} disabled={busy}>
            <Plus size={16} /> Add
          </button>
        </form>
        <ul className="divide-y text-sm dark:divide-navy-600">
          {ipRules.map((r) => (
            <li key={r._id} className="flex items-center justify-between py-2">
              <span>
                <span className="font-mono">{r.value}</span>{" "}
                <span className="text-gray-500">{r.label}</span>
              </span>
              <button onClick={() => removeIp(r)} className="text-red-600">
                <Trash2 size={16} />
              </button>
            </li>
          ))}
          {!ipRules.length && (
            <li className="py-4 text-center text-gray-500">No IP rules yet</li>
          )}
        </ul>
      </div>
    </div>
  );
}
