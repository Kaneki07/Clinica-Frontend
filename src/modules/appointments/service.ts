import { api } from '../../lib/api';
import type {
  Appointment,
  AppointmentStatus,
  Recurrence,
} from '../../lib/types';

export interface AppointmentInput {
  patientId: string;
  doctorId: string;
  specialty: string;
  date: string;
  time: string;
  note?: string;
  recurrence?: Recurrence;
  recurrenceCount?: number;
  recurrenceEnd?: string;
}

export interface RescheduleInput {
  date?: string;
  time?: string;
  doctorId?: string;
  note?: string;
  specialty?: string;
  applyToSeries?: boolean;
}

export async function listAppointments(): Promise<Appointment[]> {
  return api.get<Appointment[]>('/appointments');
}

export async function createAppointment(
  input: AppointmentInput,
): Promise<Appointment> {
  return api.post<Appointment>('/appointments', input);
}

export async function updateAppointmentStatus(
  id: string,
  status: AppointmentStatus,
): Promise<void> {
  await api.patch<void>(`/appointments/${id}`, { status });
}

export async function rescheduleAppointment(
  id: string,
  input: RescheduleInput,
): Promise<void> {
  await api.patch<void>(`/appointments/${id}`, input);
}

export async function deleteAppointment(
  id: string,
  scope: 'single' | 'series' = 'single',
): Promise<void> {
  await api.delete<void>(
    `/appointments/${id}${scope === 'series' ? '?scope=series' : ''}`,
  );
}

export async function moveAppointment(
  id: string,
  direction: 'up' | 'down',
): Promise<void> {
  await api.patch<void>(`/appointments/${id}/order`, { direction });
}
