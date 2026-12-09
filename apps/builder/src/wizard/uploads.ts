/**
 * Hàng đợi upload tuần tự (nén → upload từng file một), sống ngoài component để người dùng
 * chuyển bước trong lúc đang tải vẫn không mất tiến trình. Mỗi mục có thể thử lại khi lỗi.
 */
import { useSyncExternalStore } from 'react';

export type UploadStatus = 'queued' | 'compressing' | 'uploading' | 'done' | 'error';

export interface UploadItem {
  id: number;
  /** Tên file gốc. */
  name: string;
  /** Nhóm đích, vd `hero`, `gallery`, `session:0`, `music` – để đếm chỗ còn trống. */
  target: string;
  status: UploadStatus;
  progress: number;
  originalBytes: number;
  compressedBytes?: number;
  width?: number;
  height?: number;
  error?: string;
}

export type UploadJob = (update: (patch: Partial<UploadItem>) => void) => Promise<void>;

type Listener = () => void;

export class UploadQueue {
  private items: UploadItem[] = [];
  private jobs = new Map<number, UploadJob>();
  private listeners = new Set<Listener>();
  private chain: Promise<void> = Promise.resolve();
  private nextId = 1;

  subscribe = (l: Listener): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  snapshot = (): UploadItem[] => this.items;

  private emit() {
    this.items = this.items.slice();
    this.listeners.forEach((l) => l());
  }

  private patch(id: number, p: Partial<UploadItem>) {
    const i = this.items.findIndex((x) => x.id === id);
    if (i < 0) return;
    this.items[i] = { ...this.items[i]!, ...p };
    this.emit();
  }

  /** Số mục chưa xong (đang chờ/nén/tải) của một nhóm đích. */
  pending(target: string): number {
    return this.items.filter((x) => x.target === target && x.status !== 'done' && x.status !== 'error').length;
  }

  get busy(): boolean {
    return this.items.some((x) => x.status === 'queued' || x.status === 'compressing' || x.status === 'uploading');
  }

  enqueue(meta: { name: string; target: string; size: number }, job: UploadJob): number {
    const id = this.nextId++;
    this.items.push({ id, name: meta.name, target: meta.target, status: 'queued', progress: 0, originalBytes: meta.size });
    this.jobs.set(id, job);
    this.emit();
    this.schedule(id);
    return id;
  }

  private schedule(id: number) {
    this.chain = this.chain.then(async () => {
      const job = this.jobs.get(id);
      if (!job) return;
      try {
        await job((p) => this.patch(id, p));
        this.patch(id, { status: 'done', progress: 1 });
        this.jobs.delete(id);
      } catch (e) {
        this.patch(id, { status: 'error', error: e instanceof Error ? e.message : 'Lỗi không xác định' });
      }
    });
  }

  retry(id: number) {
    if (!this.jobs.has(id)) return;
    this.patch(id, { status: 'queued', error: undefined, progress: 0 });
    this.schedule(id);
  }

  dismiss(id: number) {
    this.jobs.delete(id);
    this.items = this.items.filter((x) => x.id !== id);
    this.emit();
  }

  clearFinished() {
    this.items = this.items.filter((x) => x.status !== 'done');
    this.emit();
  }

  /** Chờ mọi job hiện có xong (test / trước khi publish). */
  idle(): Promise<void> {
    return this.chain;
  }
}

export const uploadQueue = new UploadQueue();

export function useUploads(): UploadItem[] {
  return useSyncExternalStore(uploadQueue.subscribe, uploadQueue.snapshot);
}
