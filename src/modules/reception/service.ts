import { api } from '../../lib/api';
import type { Notification, NotificationType } from '../../lib/types';

export interface NotificationInput {
  doctorId: string;
  appointmentId?: string;
  message: string;
  type: NotificationType;
}

const NOTIFICATIONS_CHANGED_EVENT = 'clinica:notifications-changed';

function notifyChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_CHANGED_EVENT));
  }
}

export async function listNotifications(): Promise<Notification[]> {
  return api.get<Notification[]>('/notifications');
}

export async function createNotification(
  input: NotificationInput,
): Promise<Notification> {
  const notification = await api.post<Notification>('/notifications', input);
  notifyChange();
  return notification;
}

export async function markNotificationRead(id: string): Promise<void> {
  await api.patch<void>(`/notifications/${id}`, { read: true });
  notifyChange();
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.patch<void>('/notifications/read-all');
  notifyChange();
}
