import { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  CalendarDays,
  Check,
  CheckCheck,
  Clock,
  Search,
  Stethoscope,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Input,
  SearchInput,
  Select,
} from '../../components/ui';
import {
  APPOINTMENT_STATUS,
  DOCTOR_AVAILABILITY,
  cn,
  formatDate,
  formatDateTime,
  formatTime,
  pluralize,
  todayISO,
} from '../../lib/utils';
import type {
  Appointment,
  AppointmentStatus,
  DoctorAvailability,
  Notification,
  Patient,
  User,
} from '../../lib/types';
import { hasRole, useSession } from '../auth/session';
import { listPatients } from '../patients/service';
import { listDoctors } from '../users/service';
import {
  listAppointments,
  updateAppointmentStatus,
} from '../appointments/service';
import { listDoctorStatuses, setDoctorStatus } from '../doctors/service';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './service';

type Notice = { tone: 'success' | 'danger'; message: string } | null;

const NOTIFICATION_LABEL = {
  asistencia: 'Asistencia',
  cambio_orden: 'Cambio de orden',
  general: 'General',
} as const;

export default function ReceptionPanel() {
  const { user } = useSession();
  const canOperate = hasRole(user, ['admin', 'recepcion']);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<User[]>([]);
  const [statuses, setStatuses] = useState<
    Array<{ doctorId: string; status: DoctorAvailability; updatedAt?: string }>
  >([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [date, setDate] = useState('');
  const [query, setQuery] = useState('');

  async function refresh() {
    const [nextAppointments, nextPatients, nextDoctors, nextStatuses, nextNotifications] =
      await Promise.all([
        listAppointments(),
        listPatients(),
        listDoctors(),
        listDoctorStatuses(),
        listNotifications(),
      ]);
    setAppointments(nextAppointments);
    setPatients(nextPatients);
    setDoctors(nextDoctors);
    setStatuses(nextStatuses);
    setNotifications(nextNotifications);
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    refresh()
      .catch(() => {
        if (active) {
          setNotice({
            tone: 'danger',
            message: 'No se pudo cargar el panel de recepción.',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setDate(todayISO());
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const patientById = useMemo(() => {
    const map = new Map<string, Patient>();
    patients.forEach((patient) => map.set(patient.id, patient));
    return map;
  }, [patients]);

  const doctorById = useMemo(() => {
    const map = new Map<string, User>();
    doctors.forEach((candidate) => map.set(candidate.id, candidate));
    return map;
  }, [doctors]);

  const unreadCount = notifications.filter(
    (notification) => !notification.read,
  ).length;

  const pendingAppointments = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return appointments
      .filter((appointment) => {
        if (appointment.date !== date) return false;
        if (
          !['pendiente', 'confirmada', 'en_sala'].includes(appointment.status)
        ) {
          return false;
        }
        if (normalized) {
          const patient = patientById.get(appointment.patientId);
          const haystack = `${patient?.name ?? ''} ${
            patient?.lastName ?? ''
          } ${patient?.ci ?? ''}`.toLowerCase();
          if (!haystack.includes(normalized)) return false;
        }
        return true;
      })
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [appointments, date, query, patientById]);

  async function changeStatus(
    appointment: Appointment,
    status: AppointmentStatus,
    message: string,
  ) {
    setBusyId(appointment.id);
    try {
      await updateAppointmentStatus(appointment.id, status);
      setAppointments((current) =>
        current.map((item) =>
          item.id === appointment.id ? { ...item, status } : item,
        ),
      );
      setNotice({ tone: 'success', message });
    } catch {
      setNotice({
        tone: 'danger',
        message: 'No se pudo actualizar la cita.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function updateDoctorAvailability(
    doctorId: string,
    status: DoctorAvailability,
  ) {
    try {
      await setDoctorStatus(doctorId, status);
      setStatuses((current) => {
        const exists = current.some((item) => item.doctorId === doctorId);
        if (exists) {
          return current.map((item) =>
            item.doctorId === doctorId
              ? { ...item, status, updatedAt: new Date().toISOString() }
              : item,
          );
        }
        return [
          ...current,
          { doctorId, status, updatedAt: new Date().toISOString() },
        ];
      });
      setNotice({
        tone: 'success',
        message: 'Disponibilidad del doctor actualizada.',
      });
    } catch {
      setNotice({
        tone: 'danger',
        message: 'No se pudo actualizar la disponibilidad.',
      });
    }
  }

  async function markRead(notification: Notification) {
    try {
      await markNotificationRead(notification.id);
      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id ? { ...item, read: true } : item,
        ),
      );
    } catch {
      setNotice({
        tone: 'danger',
        message: 'No se pudo marcar la notificación.',
      });
    }
  }

  async function markAllRead() {
    try {
      await markAllNotificationsRead();
      setNotifications((current) =>
        current.map((item) => ({ ...item, read: true })),
      );
    } catch {
      setNotice({
        tone: 'danger',
        message: 'No se pudieron marcar las notificaciones.',
      });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wide text-brand-700 uppercase">
            Recepción
          </p>
          <h2 className="font-display mt-1 text-xl font-semibold text-slate-900">
            Control de asistencia
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Confirma la llegada de los pacientes y revisa los avisos de los
            doctores.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={unreadCount > 0 ? 'rose' : 'slate'} dot>
            {unreadCount} sin leer
          </Badge>
          <Input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="w-40"
            aria-label="Fecha de atención"
          />
        </div>
      </div>

      {notice ? <Alert tone={notice.tone}>{notice.message}</Alert> : null}

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Pacientes por confirmar"
              description="Pendientes, confirmados y en sala."
              icon={<Users className="h-4 w-4" />}
              action={
                <SearchInput
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar paciente..."
                  className="w-full sm:w-60"
                />
              }
            />

            {loading ? (
              <div className="px-6 py-12 text-center text-sm text-slate-400">
                Cargando pacientes...
              </div>
            ) : pendingAppointments.length === 0 ? (
              <EmptyState
                icon={<Search className="h-5 w-5" />}
                title="Nada pendiente por ahora"
                description="No hay pacientes esperando confirmación para la fecha seleccionada."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {pendingAppointments.map((appointment) => {
                  const patient = patientById.get(appointment.patientId);
                  const doctor = doctorById.get(appointment.doctorId);
                  const meta = APPOINTMENT_STATUS[appointment.status];

                  return (
                    <li
                      key={appointment.id}
                      className={cn(
                        'flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50/60 sm:flex-row sm:items-center sm:px-6',
                        busyId === appointment.id && 'opacity-50',
                      )}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <Avatar
                          name={patient?.name ?? 'P'}
                          lastName={patient?.lastName}
                          size="md"
                          tone={patient?.isMinor ? 'violet' : 'brand'}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-slate-800">
                              {patient
                                ? `${patient.name} ${patient.lastName}`
                                : 'Paciente eliminado'}
                            </p>
                            <Badge tone={meta.tone} dot>
                              {meta.label}
                            </Badge>
                            {patient?.isMinor ? (
                              <Badge tone="violet">Menor</Badge>
                            ) : null}
                          </div>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatTime(appointment.time)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <UserRound className="h-3 w-3" />
                              {patient?.ci ?? 'Sin cédula'}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Stethoscope className="h-3 w-3" />
                              {doctor
                                ? `Dr(a). ${doctor.lastName}`
                                : 'Sin doctor'}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        {appointment.status === 'pendiente' ? (
                          <Button
                            size="sm"
                            variant="soft"
                            disabled={!canOperate || busyId === appointment.id}
                            onClick={() =>
                              void changeStatus(
                                appointment,
                                'confirmada',
                                'Llegada del paciente confirmada.',
                              )
                            }
                          >
                            <Check className="h-3.5 w-3.5" />
                            Confirmar llegada
                          </Button>
                        ) : null}

                        {appointment.status === 'confirmada' ? (
                          <Button
                            size="sm"
                            variant="soft"
                            disabled={!canOperate || busyId === appointment.id}
                            onClick={() =>
                              void changeStatus(
                                appointment,
                                'en_sala',
                                'Paciente pasado a sala de espera.',
                              )
                            }
                          >
                            <Check className="h-3.5 w-3.5" />
                            Pasar a sala
                          </Button>
                        ) : null}

                        {appointment.status === 'en_sala' ? (
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={!canOperate || busyId === appointment.id}
                            onClick={() =>
                              void changeStatus(
                                appointment,
                                'atendida',
                                'Paciente marcado como atendido.',
                              )
                            }
                          >
                            <Check className="h-3.5 w-3.5" />
                            Atendida
                          </Button>
                        ) : null}

                        {['pendiente', 'confirmada'].includes(
                          appointment.status,
                        ) ? (
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Marcar como no asistió"
                            aria-label="Marcar como no asistió"
                            disabled={!canOperate || busyId === appointment.id}
                            onClick={() =>
                              void changeStatus(
                                appointment,
                                'no_asistio',
                                'Paciente marcado como no asistió.',
                              )
                            }
                          >
                            <X className="h-4 w-4 text-slate-400" />
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400 sm:px-6">
              {pluralize(
                pendingAppointments.length,
                'paciente en seguimiento',
                'pacientes en seguimiento',
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Notificaciones de doctores"
              description="Avisos de asistencia, cambios de orden y mensajes."
              icon={<BellRing className="h-4 w-4" />}
              action={
                unreadCount > 0 ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void markAllRead()}
                  >
                    <CheckCheck className="h-4 w-4" />
                    Marcar todas
                  </Button>
                ) : (
                  <Badge tone="slate">Al día</Badge>
                )
              }
            />

            {notifications.length === 0 ? (
              <EmptyState
                icon={<BellRing className="h-5 w-5" />}
                title="Sin notificaciones"
                description="Los doctores no han enviado avisos todavía."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {notifications.map((notification) => {
                  const doctor = doctorById.get(notification.doctorId);
                  const appointment = notification.appointmentId
                    ? appointments.find(
                        (item) => item.id === notification.appointmentId,
                      )
                    : undefined;
                  const patient = appointment
                    ? patientById.get(appointment.patientId)
                    : undefined;

                  return (
                    <li
                      key={notification.id}
                      className={cn(
                        'flex gap-3 px-5 py-4 sm:px-6',
                        !notification.read && 'bg-brand-50/40',
                      )}
                    >
                      <span
                        className={cn(
                          'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                          notification.read
                            ? 'bg-slate-300'
                            : 'bg-brand-500 animate-soft-pulse',
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-slate-800">
                            {doctor
                              ? `Dr(a). ${doctor.name} ${doctor.lastName}`
                              : 'Doctor'}
                          </p>
                          <Badge tone="sky">
                            {NOTIFICATION_LABEL[notification.type]}
                          </Badge>
                          {!notification.read ? (
                            <Badge tone="rose">Nueva</Badge>
                          ) : null}
                        </div>
                        <p className="mt-1 text-sm text-slate-600">
                          {notification.message}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {formatDateTime(notification.createdAt)}
                          {patient
                            ? ` · ${patient.name} ${patient.lastName}`
                            : ''}
                        </p>
                      </div>
                      {!notification.read ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void markRead(notification)}
                          title="Marcar como leída"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Disponibilidad médica"
              description="Estado actual de cada doctor."
              icon={<Stethoscope className="h-4 w-4" />}
            />
            <ul className="divide-y divide-slate-100">
              {doctors.map((doctor) => {
                const status =
                  statuses.find((item) => item.doctorId === doctor.id)
                    ?.status ?? 'disponible';
                const meta = DOCTOR_AVAILABILITY[status];
                return (
                  <li key={doctor.id} className="px-5 py-3.5 sm:px-6">
                    <div className="flex items-center gap-3">
                      <Avatar
                        name={doctor.name}
                        lastName={doctor.lastName}
                        size="sm"
                        tone="sky"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          Dr(a). {doctor.name} {doctor.lastName}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {doctor.specialty}
                        </p>
                      </div>
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                    </div>
                    <Select
                      value={status}
                      onChange={(event) =>
                        void updateDoctorAvailability(
                          doctor.id,
                          event.target.value as DoctorAvailability,
                        )
                      }
                      disabled={!canOperate}
                      className="mt-2"
                      aria-label={`Cambiar disponibilidad de ${doctor.name}`}
                    >
                      {(
                        Object.keys(DOCTOR_AVAILABILITY) as DoctorAvailability[]
                      ).map((value) => (
                        <option key={value} value={value}>
                          {DOCTOR_AVAILABILITY[value].label}
                        </option>
                      ))}
                    </Select>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card>
            <CardHeader
              title="Resumen del día"
              description={date ? formatDate(date) : 'Sin fecha seleccionada'}
              icon={<CalendarDays className="h-4 w-4" />}
            />
            <div className="grid grid-cols-2 gap-3 p-5 sm:p-6">
              {(
                ['pendiente', 'confirmada', 'en_sala', 'atendida'] as const
              ).map((status) => {
                const count = appointments.filter(
                  (appointment) =>
                    appointment.date === date && appointment.status === status,
                ).length;
                const meta = APPOINTMENT_STATUS[status];
                return (
                  <div
                    key={status}
                    className="rounded-xl border border-slate-100 bg-slate-50/60 p-3"
                  >
                    <p className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
                      {meta.label}
                    </p>
                    <p className="font-display mt-1 text-2xl font-semibold text-slate-900">
                      {count}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
