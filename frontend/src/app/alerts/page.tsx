
"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import ResourcePage from "@/components/ResourcePage";
import { apiRequest } from "@/lib/api";

interface Server {
  name: string;
  status: string;
}

export default function AlertsPage() {
  const [servers, setServers] = useState<Server[]>([]);

  useEffect(() => {
    apiRequest<{ data: Server[] }>("/api/servers?limit=100")
      .then((response) => setServers(response.data))
      .catch((error) => console.error("Alerts error:", error));
  }, []);

  const alerts = servers
    .filter((server) =>
      ["DEGRADED", "OFFLINE", "UNKNOWN"].includes(
        server.status.toUpperCase()
      )
    )
    .map((server) => {
      const status = server.status.toUpperCase();

      return [
        status === "OFFLINE"
          ? "Server unavailable"
          : status === "DEGRADED"
            ? "Server health degraded"
            : "Server status unknown",
        server.name,
        status === "OFFLINE" ? "Critical" : "Warning",
        status === "OFFLINE" ? "Open" : "Active",
      ];
    });

  return (
    <ResourcePage
      title="Alerts"
      description="Review incidents and infrastructure warnings."
      icon={Bell}
      columns={["Incident", "Server", "Severity", "Status"]}
      rows={alerts}
    />
  );
}
