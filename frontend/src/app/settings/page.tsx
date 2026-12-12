
"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  BellRing,
  Check,
  Info,
  Layers,
  Settings,
  ShieldCheck,
} from "lucide-react";

type Preferences = {
  monitoring: boolean;
  alerting: boolean;
  environment: string;
};

const DEFAULT_PREFERENCES: Preferences = {
  monitoring: true,
  alerting: true,
  environment: "Development",
};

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
      <div className="flex min-w-0 items-center gap-4">
        <div className={`shrink-0 rounded-xl p-3 ${color}`}>
          <Icon size={21} />
        </div>

        <div>
          <p className="font-semibold text-slate-900">{title}</p>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={`Enable ${title}`}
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
    </div>
  );
}

export default function SettingsPage() {
  const [preferences, setPreferences] = useState<Preferences>(
    DEFAULT_PREFERENCES
  );
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cloudopsSettings");

      if (saved) {
        const parsed = JSON.parse(saved);

        setPreferences({
          monitoring:
            typeof parsed.monitoring === "boolean"
              ? parsed.monitoring
              : DEFAULT_PREFERENCES.monitoring,
          alerting:
            typeof parsed.alerting === "boolean"
              ? parsed.alerting
              : DEFAULT_PREFERENCES.alerting,
          environment: ["Development", "Staging", "Production"].includes(
            parsed.environment
          )
            ? parsed.environment
            : DEFAULT_PREFERENCES.environment,
        });
      }
    } catch {
      setPreferences(DEFAULT_PREFERENCES);
    }

    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;

    localStorage.setItem("cloudopsSettings", JSON.stringify(preferences));
  }, [preferences, loaded]);

  const updatePreference = (key: "monitoring" | "alerting") => {
    setPreferences((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
          <Settings size={23} />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your workspace preferences and application configuration.
          </p>
        </div>
      </div>

      {/* System preferences */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <ShieldCheck size={21} className="text-blue-600" />

            <div>
              <h2 className="font-semibold text-slate-900">
                System preferences
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Configure your monitoring and alerting preferences.
              </p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-100 px-6">
          <SettingRow
            icon={Activity}
            title="Monitoring"
            description="Enable infrastructure metric collection preference."
            enabled={preferences.monitoring}
            onChange={() => updatePreference("monitoring")}
            color="bg-blue-50 text-blue-600"
          />

          <SettingRow
            icon={BellRing}
            title="Alerting"
            description="Enable threshold-based alert generation preference."
            enabled={preferences.alerting}
            onChange={() => updatePreference("alerting")}
            color="bg-amber-50 text-amber-600"
          />
        </div>
      </section>

      {/* Application environment */}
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
              Select the environment label for this workspace.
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
            value={preferences.environment}
            onChange={(event) =>
              setPreferences((current) => ({
                ...current,
                environment: event.target.value,
              }))
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            <option value="Development">Development</option>
            <option value="Staging">Staging</option>
            <option value="Production">Production</option>
          </select>
        </div>

        <div className="mt-5 flex items-start gap-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
          <Info size={17} className="mt-0.5 shrink-0" />
          <p>
            This is a workspace preference stored locally in your browser.
            It does not change the actual deployment environment or backend
            monitoring configuration.
          </p>
        </div>
      </section>

      {/* Save status */}
      <div className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
        <Check size={17} />
        <span>
          Preferences are saved automatically on this browser.
        </span>
      </div>

      <p className="text-center text-xs text-slate-400">
        CloudOps Manager · Settings
      </p>
    </div>
  );
}
