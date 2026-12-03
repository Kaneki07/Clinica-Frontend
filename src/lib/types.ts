export type Role = 'jefe' | 'admin' | 'doctor' | 'recepcion';

export type Permission =
  | 'patients.create'
  | 'patients.viewAll'
  | 'patients.delete'
  | 'appointments.create'
  | 'appointments.manage'
  | 'appointments.delete'
  | 'appointments.saturday'
  | 'users.manage'
  | 'settings.manage'
  | 'reception.checkin'
  | 'doctors.manage';

export type AppointmentStatus =
  | 'pendiente'
  | 'asistio'
  | 'no_asistio';

export type CiType = 'V' | 'E' | 'M' | 'N' | 'SC';

export type Recurrence =
  | 'none'
  | 'daily'
  | 'weekly'
  | 'biweekly'
  | 'monthly';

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
  permissions: Permission[];
  patientLimit?: number | null;
  workDays: string[];
  mustChangePassword: boolean;
  recoveryCode?: string;
  createdAt: string;
}

export interface Patient {
  id: string;
  ci: string | null;
  ciType?: CiType | null;
  name: string;
  lastName: string;
  birthDate?: string | null;
  area: string;
  phone?: string;
  isMinor: boolean;
  guardianName?: string;
  guardianCi?: string;
  registeredById?: string;
  registeredByName?: string;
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
  recurrence: Recurrence;
  recurrenceEnd?: string;
  seriesId?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  patientName?: string;
  patientLastName?: string;
  patientCi?: string;
  patientCiType?: CiType | null;
  doctorName?: string;
  doctorLastName?: string;
  doctorSpecialty?: string;
  createdByName?: string;
  seriesCount?: number;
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
  inConsultation: boolean;
  updatedAt: string;
}

export interface ClinicSettings {
  id: string;
  dailyPatientLimit: number;
  maxAdminAccounts: number;
  updatedAt: string;
}

export interface Specialty {
  id: string;
  name: string;
  active: boolean;
  createdAt: string;
}

export interface Session {
  user: User;
  loginAt: string;
  token?: string;
}

export interface SetupStatus {
  required: boolean;
  jefeExists: boolean;
  adminExists: boolean;
}

export interface SetupAccountInput {
  ci: string;
  name: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  area?: string;
}

export interface SetupResult {
  user: User;
  token: string;
  accounts: {
    jefe: User & { recoveryCode: string };
    admin: (User & { recoveryCode: string }) | null;
  };
}

export interface RecoveryRequest {
  id: string;
  status: 'pending' | 'resolved' | 'rejected';
  note?: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    lastName: string;
    email: string;
    ci: string;
    role: Role;
  };
}

export type BadgeTone =
  | 'brand'
  | 'emerald'
  | 'sky'
  | 'amber'
  | 'rose'
  | 'slate'
  | 'violet';
