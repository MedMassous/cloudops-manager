
"use client";

import { useEffect, useState } from "react";
import { Activity } from "lucide-react";
import ResourcePage from "@/components/ResourcePage";
import { apiRequest } from "@/lib/api";

interface Server {
  name: string;
  provider: string;
  region: string;
  cpuCores: number;
  ramGb: number;
  status: string;
}

export default function MonitoringPage() {
  const [servers, setServers] = useState<Server[]>([]);

  useEffect(() => {
    apiRequest<{ data: Server[] }>("/api/servers?limit=100")
      .then((response) => setServers(response.data))
      .catch((error) => console.error("Monitoring error:", error));
  }, []);

  return (
    <ResourcePage
      title="Monitoring"
      description="Infrastructure inventory and server health status."
      icon={Activity}
      columns={[
        "Server",
        "Provider",
        "Region",
        "CPU Cores",
        "RAM",
        "Status",
      ]}
      rows={servers.map((server) => [
        server.name,
        server.provider,
        server.region,
        String(server.cpuCores),
        `${server.ramGb} GB`,
        server.status,
      ])}
    />
  );
}
