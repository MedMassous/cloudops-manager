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
import {
  DEFAULT_WORKSPACE_SETTINGS,
  getStoredSettings,
  saveStoredSettings,
  type WorkspaceEnvironment,
  type WorkspaceSettings,
} from "@/lib/auth";
import {
  CARD_CLASS,
  EnvironmentTypeBadge,
  PageContainer,
  PageHeader,
  SELECT_CLASS,
} from "@/components/ui";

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
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}
        >
          <Icon size={20} />
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-900">{title}</p>
          <p className="mt-0.5 text-sm text-slate-500">{description}</p>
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
  const [preferences, setPreferences] = useState<WorkspaceSettings>(
    DEFAULT_WORKSPACE_SETTINGS
  );
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setPreferences(getStoredSettings());
    setLoaded(true);
  }, []);

  function updatePreferences(next: WorkspaceSettings) {
    setPreferences(next);
    if (loaded) {
      saveStoredSettings(next);
    }
  }

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader
        icon={Settings}
        title="Settings"
        description="Manage browser-local workspace preferences and labels."
      />

      <section className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <ShieldCheck size={19} />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              System preferences
            </h2>
            <p className="text-sm text-slate-500">
              Configure your monitoring and alerting UI indicators.
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100 px-6">
          <SettingRow
            icon={Activity}
            title="Monitoring"
            description="Show infrastructure metric collection preference as active."
            enabled={preferences.monitoring}
            onChange={() =>
              updatePreferences({
                ...preferences,
                monitoring: !preferences.monitoring,
              })
            }
            color="bg-blue-50 text-blue-600"
          />

          <SettingRow
            icon={BellRing}
            title="Alerting"
            description="Show threshold-based alert generation preference as active."
            enabled={preferences.alerting}
            onChange={() =>
              updatePreferences({
                ...preferences,
                alerting: !preferences.alerting,
              })
            }
            color="bg-amber-50 text-amber-600"
          />
        </div>
      </section>

      <section className={`p-6 ${CARD_CLASS}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Layers size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Application environment label
              </h2>
              <p className="text-sm text-slate-500">
                Updates the workspace environment badge shown in the header.
              </p>
            </div>
          </div>

          <EnvironmentTypeBadge type={preferences.environment} />
        </div>

        <div className="mt-5 max-w-sm">
          <label
            htmlFor="environment"
            className="mb-1.5 block text-sm font-semibold text-slate-700"
          >
            Environment
          </label>
          <select
            id="environment"
            value={preferences.environment}
            onChange={(event) =>
              updatePreferences({
                ...preferences,
                environment: event.target.value as WorkspaceEnvironment,
              })
            }
            className={SELECT_CLASS}
          >
            <option value="Development">Development</option>
            <option value="Staging">Staging</option>
            <option value="Production">Production</option>
          </select>
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-sm text-blue-800">
          <Info size={16} className="mt-0.5 shrink-0 text-blue-600" />
          <p>
            Stored locally in your browser. Changing these settings updates the
            interface immediately but does not modify backend infrastructure or
            API behavior.
          </p>
        </div>
      </section>

      <div className="flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
        <Check size={16} />
        <span>Preferences are saved automatically in this browser.</span>
      </div>
    </PageContainer>
  );
}
