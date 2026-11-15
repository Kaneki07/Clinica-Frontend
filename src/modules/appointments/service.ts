import { api } from '../../lib/api';
import type { Appointment, AppointmentStatus } from '../../lib/types';

export interface AppointmentInput {
  patientId: string;
  doctorId: string;
  specialty: string;
  date: string;
  time: string;
  note?: string;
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

export async function deleteAppointment(id: string): Promise<void> {
  await api.delete<void>(`/appointments/${id}`);
}

export async function moveAppointment(
  id: string,
  direction: 'up' | 'down',
): Promise<void> {
  await api.patch<void>(`/appointments/${id}/order`, { direction });
}
