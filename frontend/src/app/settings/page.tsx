
"use client";

import { useState } from "react";
import {
  Activity,
  BellRing,
  Layers,
  Settings,
  ShieldCheck,
  Info,
  Check,
} from "lucide-react";

function Toggle({
  enabled,
  onChange,
}: {
  enabled: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
        enabled ? "bg-blue-600" : "bg-slate-300"
      }`}
    >
      <span
        className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-all ${
          enabled ? "left-6" : "left-1"
        }`}
      />
    </button>
  );
}

function SettingRow({
  icon: Icon,
  title,
  description,
  enabled,
  onChange,
  color,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  enabled: boolean;
  onChange: () => void;
  color: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-5">
      <div className="flex items-center gap-4">
        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={21} />
        </div>
        <div>
          <p className="font-semibold text-slate-900">{title}</p>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
      </div>
      <Toggle enabled={enabled} onChange={onChange} />
    </div>
  );
}

export default function SettingsPage() {
  const [monitoring, setMonitoring] = useState(true);
  const [alerting, setAlerting] = useState(true);
  const [environment, setEnvironment] = useState("Development");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
          <Settings size={23} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage application preferences and configuration.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <Activity size={20} />
            </div>
            <p className="text-sm font-medium text-slate-500">
              Monitoring
            </p>
          </div>
          <p className="mt-3 text-xl font-bold text-slate-900">
            {monitoring ? "Enabled" : "Disabled"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Infrastructure metrics collection
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <BellRing size={20} />
            </div>
            <p className="text-sm font-medium text-slate-500">
              Alerting
            </p>
          </div>
          <p className="mt-3 text-xl font-bold text-slate-900">
            {alerting ? "Enabled" : "Disabled"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Threshold-based alert generation
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <ShieldCheck size={21} className="text-blue-600" />
            <div>
              <h2 className="font-semibold text-slate-900">
                System preferences
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Configure monitoring and alerting preferences.
              </p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-100 px-6">
          <SettingRow
            icon={Activity}
            title="Monitoring"
            description="Enable infrastructure metric collection."
            enabled={monitoring}
            onChange={() => setMonitoring(!monitoring)}
            color="bg-blue-50 text-blue-600"
          />

          <SettingRow
            icon={BellRing}
            title="Alerting"
            description="Enable threshold-based alert generation."
            enabled={alerting}
            onChange={() => setAlerting(!alerting)}
            color="bg-amber-50 text-amber-600"
          />
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
            <Layers size={21} />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900">
              Application environment
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Select the environment label for this prototype.
            </p>
          </div>
        </div>

        <div className="mt-6 max-w-sm">
          <label
            htmlFor="environment"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Environment
          </label>

          <select
            id="environment"
            value={environment}
            onChange={(event) => setEnvironment(event.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            <option value="Development">Development</option>
            <option value="Staging">Staging</option>
            <option value="Production">Production</option>
          </select>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
          <Info size={17} className="mt-0.5 shrink-0" />
          <p>
            Prototype only. Changing this selection does not change
            the actual deployment environment.
          </p>
        </div>
      </section>

      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
        <Check size={16} className="text-emerald-600" />
        Settings are currently managed locally and are not saved to the backend.
      </div>

      <p className="text-center text-xs text-slate-400">
        CloudOps Manager · Settings
      </p>
    </div>
  );
}
