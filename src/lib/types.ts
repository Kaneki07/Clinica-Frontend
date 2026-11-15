export type Role = 'admin' | 'doctor' | 'recepcion';

export type AppointmentStatus =
  | 'pendiente'
  | 'confirmada'
  | 'en_sala'
  | 'atendida'
  | 'cancelada'
  | 'no_asistio';

export type DoctorAvailability = 'disponible' | 'en_consulta' | 'ausente';

export type NotificationType = 'asistencia' | 'cambio_orden' | 'general';

export interface User {
  id: string;
  ci: string;
  name: string;
  lastName: string;
  email: string;
  role: Role;
  specialty?: string;
  area?: string;
  phone?: string;
  active: boolean;
  createdAt: string;
}

export interface Patient {
  id: string;
  ci: string | null;
  name: string;
  lastName: string;
  birthDate?: string | null;
  area: string;
  phone?: string;
  isMinor: boolean;
  guardianName?: string;
  guardianCi?: string;
  createdAt: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  specialty: string;
  date: string;
  time: string;
  note?: string;
  status: AppointmentStatus;
  order: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  appointmentId?: string;
  doctorId: string;
  message: string;
  type: NotificationType;
  createdAt: string;
  read: boolean;
}

export interface DoctorStatus {
  doctorId: string;
  status: DoctorAvailability;
  updatedAt: string;
}

export interface Session {
  user: User;
  loginAt: string;
}

export type BadgeTone =
  | 'brand'
  | 'emerald'
  | 'sky'
  | 'amber'
  | 'rose'
  | 'slate'
  | 'violet';
