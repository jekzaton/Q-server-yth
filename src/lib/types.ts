export type QueueItem = {
  queueNumber: string;
  roomName: string;
  servicePointName: string;
  calledAt: string;
};

export type ServicePoint = { id: string; name: string };

export type CurrentQueueResponse = {
  servicePointId: string;
  servicePointName: string;
  current: QueueItem | null;
  recent: QueueItem[];
  fetchedAt: string;
  demo: boolean;
};

export type VisitInfo = {
  vn: string;
  queueNumber: string;
  roomId: string | null;
  patientName: string;
  hn: string;
  visitDate: string;
};
