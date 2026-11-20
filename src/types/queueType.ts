export interface QueueItem {
  queueNumber: string;
  roomName: string;
  servicePointName?: string;
  calledAt: string;
}

export interface QueuePanelData {
  demo?: boolean;
  servicePointName?: string;
}

export interface QueuePanelProps {
  servicePointId: string | number;

  current: QueueItem | null | undefined;
  others: QueueItem[];

  queue: QueuePanelData | null;

  error: string | null;
  refreshing: boolean;

  lastSuccess: Date | null;

  manualRefresh: () => void | Promise<void>;

  queueTime: (value: string) => string;

  bangkokTime: (date: Date, withSeconds?: boolean) => string;
}

export interface QueueItem {
  queueNumber: string;
  roomName: string;
  servicePointName?: string;
  calledAt: string;
}

export interface QueuePanelData {
  demo?: boolean;
  servicePointName?: string;
}
