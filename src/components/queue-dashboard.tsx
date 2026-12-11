"use client";

import React, { memo, useState, useCallback } from "react";
import QueueNavbar from "./queue/QueueNavbar";
import WelcomeMedia from "./queue/WelcomeMedia";
import CurrentQueueCard from "./queue/CurrentQueueCard";
import RecentQueueList from "./queue/RecentQueueList";
import QueueStatusFooter from "./queue/QueueStatusFooter";
import QueueCallModal from "./queue/QueueCallModal";
import EndpointSelectorModal, {
  type EndpointConfig,
} from "./queue/EndpointSelectorModal";
import {
  useQueueAnnouncement,
  type QueueAnnouncementItem,
} from "@/hooks/useQueueAnnouncement";

const FALLBACK_ENDPOINT_CONFIG: EndpointConfig = {
  serverUrl: "",
  servicePointId: "ALL",
  servicePointName: "ทุกจุดบริการ (ทั้งหมด)",
};

interface RightQueueColumnProps {
  currentQueue: QueueAnnouncementItem | null;
  recentQueues: QueueAnnouncementItem[];
  isAnnouncing: boolean;
}

const RightQueueColumn = memo(function RightQueueColumn({
  currentQueue,
  recentQueues,
  isAnnouncing,
}: RightQueueColumnProps) {
  return (
    <aside className="col-span-12 lg:col-span-5 flex flex-col gap-4 h-full min-h-0">
      <div className="flex-[1.15] min-h-0">
        <CurrentQueueCard queue={currentQueue} isAnnouncing={isAnnouncing} />
      </div>

      <div className="flex-1 min-h-0">
        <RecentQueueList queues={recentQueues.slice(0, 4)} />
      </div>
    </aside>
  );
});

export function QueueDashboard() {
  const [isEndpointModalOpen, setIsEndpointModalOpen] = useState(false);

  const announcement = useQueueAnnouncement();
  const endpointConfig =
    announcement?.endpointConfig ?? FALLBACK_ENDPOINT_CONFIG;
  const updateEndpointConfig = announcement?.updateEndpointConfig ?? (() => {});
  const servicePoints = announcement?.servicePoints ?? [];
  const fetchServicePoints =
    announcement?.fetchServicePoints ?? (async () => {});
  const currentQueue = announcement?.currentQueue ?? null;
  const recentQueues = announcement?.recentQueues ?? [];
  const isAnnouncing = announcement?.isAnnouncing ?? false;
  const audioUnlocked = announcement?.audioUnlocked ?? false;
  const unlockAudio = announcement?.unlockAudio ?? (() => {});
  const testAnnouncementVoice =
    announcement?.testAnnouncementVoice ?? (() => {});
  const connectionStatus = announcement?.connectionStatus ?? "reconnecting";
  const announcementText = announcement?.announcementText ?? "";

  const handleSelectServicePoint = useCallback(
    (spId: string, spName: string) => {
      updateEndpointConfig({
        ...endpointConfig,
        servicePointId: spId,
        servicePointName: spName,
      });
    },
    [endpointConfig, updateEndpointConfig],
  );

  return (
    <div className="h-dvh w-screen overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 text-slate-50 flex flex-col select-none">
      <QueueNavbar
        audioUnlocked={audioUnlocked}
        onUnlockAudio={unlockAudio}
        onTestVoice={testAnnouncementVoice}
        isAnnouncing={isAnnouncing}
        endpointConfig={endpointConfig}
        servicePoints={servicePoints}
        onSelectServicePoint={handleSelectServicePoint}
        onOpenEndpointModal={() => setIsEndpointModalOpen(true)}
      />

      <main className="flex-1 min-h-0 grid grid-cols-12 gap-4 p-4">
        <section className="col-span-12 lg:col-span-7 h-full min-h-0 rounded-2xl overflow-hidden bg-black/60 border border-white/10 shadow-xl flex flex-col">
          <WelcomeMedia
            isAnnouncing={isAnnouncing}
            serverUrl={endpointConfig.serverUrl}
          />
        </section>

        <RightQueueColumn
          currentQueue={currentQueue}
          recentQueues={recentQueues}
          isAnnouncing={isAnnouncing}
        />
      </main>

      <QueueStatusFooter
        status={connectionStatus}
        announcementText={announcementText}
      />

      {/* Pop-up แจ้งเตือนเรียกคิวขนาดใหญ่กลางหน้าจอ */}
      <QueueCallModal queue={currentQueue} isAnnouncing={isAnnouncing} />

      <EndpointSelectorModal
        isOpen={isEndpointModalOpen}
        onClose={() => setIsEndpointModalOpen(false)}
        config={endpointConfig}
        servicePoints={servicePoints}
        onSave={updateEndpointConfig}
        onRefreshServicePoints={fetchServicePoints}
      />
    </div>
  );
}

export default QueueDashboard;
