import { useEffect, useMemo, useState, type SyntheticEvent } from 'react';
import {
  BellRing,
  CalendarDays,
  Check,
  CheckCheck,
  Clock,
  IdCard,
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
  Field,
  Input,
  SearchInput,
  Select,
} from '../../components/ui';
import {
  APPOINTMENT_STATUS,
  CI_TYPES,
  cn,
  doctorStatusMeta,
  formatCi,
  formatDate,
  formatDateTime,
  formatTime,
  hasPermission,
  pluralize,
  todayISO,
} from '../../lib/utils';
import type {
  Appointment,
  AppointmentStatus,
  CiType,
  ClinicSettings,
  DoctorStatus,
  Notification,
  Patient,
  User,
} from '../../lib/types';
import { useSession } from '../auth/session';
import { listPatients } from '../patients/service';
import { listDoctors } from '../users/service';
import {
  listAppointments,
  updateAppointmentStatus,
} from '../appointments/service';
import { listDoctorStatuses } from '../doctors/service';
import { getSettings } from '../settings/service';
import {
  checkInPatient,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type CheckInResult,
} from './service';

type Notice = { tone: 'success' | 'danger'; message: string } | null;

const NOTIFICATION_LABEL = {
  asistencia: 'Asistencia',
  cambio_orden: 'Cambio de orden',
  general: 'General',
} as const;

export default function ReceptionPanel() {
  const { user } = useSession();
  const canCheckIn = hasPermission(user, 'reception.checkin');
  const canManageAppointments = hasPermission(user, 'appointments.manage');

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<User[]>([]);
  const [statuses, setStatuses] = useState<DoctorStatus[]>([]);
  const [settings, setSettings] = useState<ClinicSettings | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [query, setQuery] = useState('');

  const [ciType, setCiType] = useState<CiType>('V');
  const [ci, setCi] = useState('');
  const [checking, setChecking] = useState(false);
  const [checkInResult, setCheckInResult] = useState<CheckInResult | null>(null);

  const date = todayISO();

  async function refresh() {
    const [
      nextAppointments,
      nextPatients,
      nextDoctors,
      nextStatuses,
      nextNotifications,
      nextSettings,
    ] = await Promise.all([
      listAppointments(),
      listPatients(),
      listDoctors(),
      listDoctorStatuses(),
      listNotifications(),
      getSettings(),
    ]);
    setAppointments(nextAppointments);
    setPatients(nextPatients);
    setDoctors(nextDoctors);
    setStatuses(nextStatuses);
    setNotifications(nextNotifications);
    setSettings(nextSettings);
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

  const dailyLimit = settings?.dailyPatientLimit ?? 0;
  const todayCount = appointments.length;
  const atLimit = dailyLimit > 0 && todayCount >= dailyLimit;

  const visibleAppointments = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return appointments
      .filter((appointment) => {
        if (!normalized) return true;
        const patient = patientById.get(appointment.patientId);
        const haystack = `${
          appointment.patientName ?? patient?.name ?? ''
        } ${appointment.patientLastName ?? patient?.lastName ?? ''} ${
          appointment.patientCi ?? patient?.ci ?? ''
        }`.toLowerCase();
        return haystack.includes(normalized);
      })
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [appointments, query, patientById]);

  async function handleCheckIn(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);

    if (ciType !== 'NP' && !ci.trim()) {
      setNotice({
        tone: 'danger',
        message: 'Ingresa la cédula del paciente para consultar su cita.',
      });
      return;
    }

    if (ciType === 'NP') {
      setNotice({
        tone: 'danger',
        message:
          'Los pacientes sin cédula no se pueden buscar. Pide su número de historia o registra un documento.',
      });
      return;
    }

    setChecking(true);
    try {
      const result = await checkInPatient({ ci: ci.trim(), ciType, date });
      setCheckInResult(result);
      setAppointments((current) => {
        const exists = current.some((item) => item.id === result.appointment.id);
        if (exists) {
          return current.map((item) =>
            item.id === result.appointment.id ? result.appointment : item,
          );
        }
        return [...current, result.appointment];
      });
      setPatients((current) => {
        if (current.some((item) => item.id === result.patient.id)) return current;
        return [result.patient, ...current];
      });
      setCi('');
      setNotice({
        tone: 'success',
        message: result.alreadyPresent
          ? 'El paciente ya estaba marcado como presente.'
          : `Paciente ${result.patient.name} ${result.patient.lastName} marcado como presente.`,
      });
    } catch (error) {
      setCheckInResult(null);
      setNotice({
        tone: 'danger',
        message:
          error instanceof Error
            ? error.message
            : 'No se pudo confirmar la llegada del paciente.',
      });
    } finally {
      setChecking(false);
    }
  }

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
            Busca al paciente por cédula y marca su llegada. Solo verás las citas
            del día.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={unreadCount > 0 ? 'rose' : 'slate'} dot>
            {unreadCount} sin leer
          </Badge>
          <Badge tone={atLimit ? 'rose' : 'brand'} dot>
            {todayCount} / {dailyLimit || '—'} pacientes hoy
          </Badge>
        </div>
      </div>

      {notice ? <Alert tone={notice.tone}>{notice.message}</Alert> : null}

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Consultar cita por cédula"
              description="Al ingresar la cédula, la cita del día pasa a estado «Presente»."
              icon={<IdCard className="h-4 w-4" />}
            />
            <form
              onSubmit={handleCheckIn}
              className="grid gap-3 p-5 sm:grid-cols-[140px_1fr_auto] sm:items-end sm:p-6"
            >
              <Field label="Tipo" htmlFor="checkin-ci-type">
                <Select
                  id="checkin-ci-type"
                  value={ciType}
                  onChange={(event) => setCiType(event.target.value as CiType)}
                  disabled={!canCheckIn}
                >
                  {CI_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.short} — {type.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Cédula del paciente" htmlFor="checkin-ci">
                <Input
                  id="checkin-ci"
                  value={ci}
                  onChange={(event) => setCi(event.target.value)}
                  placeholder="12345678"
                  inputMode="numeric"
                  disabled={!canCheckIn || ciType === 'NP'}
                />
              </Field>
              <Button
                type="submit"
                loading={checking}
                disabled={!canCheckIn || ciType === 'NP'}
                className="h-10"
              >
                <Search className="h-4 w-4" />
                Marcar presente
              </Button>
            </form>
            <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400 sm:px-6">
              {atLimit
                ? 'Se alcanzó el límite diario configurado. No se pueden agendar más pacientes para hoy.'
                : `Quedan ${Math.max(dailyLimit - todayCount, 0)} cupos disponibles para hoy.`}
            </div>
          </Card>

          {checkInResult ? (
            <Card className="border-brand-200 bg-brand-50/40">
              <CardHeader
                title="Cita encontrada"
                description={
                  checkInResult.alreadyPresent
                    ? 'El paciente ya estaba registrado como presente.'
                    : 'La llegada del paciente quedó confirmada.'
                }
                icon={<Check className="h-4 w-4" />}
              />
              <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex items-start gap-3">
                  <Avatar
                    name={checkInResult.patient.name}
                    lastName={checkInResult.patient.lastName}
                    size="md"
                    tone={checkInResult.patient.isMinor ? 'violet' : 'brand'}
                  />
                  <div>
                    <p className="font-semibold text-slate-800">
                      {checkInResult.patient.name}{' '}
                      {checkInResult.patient.lastName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatCi(
                        checkInResult.patient.ciType,
                        checkInResult.patient.ci,
                      )}{' '}
                      · {checkInResult.appointment.specialty}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTime(checkInResult.appointment.time)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Stethoscope className="h-3 w-3" />
                        {checkInResult.appointment.doctorName
                          ? `Dr(a). ${checkInResult.appointment.doctorName} ${checkInResult.appointment.doctorLastName ?? ''}`
                          : 'Sin doctor'}
                      </span>
                    </p>
                  </div>
                </div>
                <Badge
                  tone={APPOINTMENT_STATUS[checkInResult.appointment.status].tone}
                  dot
                >
                  {APPOINTMENT_STATUS[checkInResult.appointment.status].label}
                </Badge>
              </div>
            </Card>
          ) : null}

          <Card>
            <CardHeader
              title="Pacientes de hoy"
              description="Solo se muestran las citas registradas para la fecha actual."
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
            ) : visibleAppointments.length === 0 ? (
              <EmptyState
                icon={<Search className="h-5 w-5" />}
                title="Sin pacientes registrados hoy"
                description="Aún no hay citas para la fecha de hoy."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {visibleAppointments.map((appointment) => {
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
                          name={appointment.patientName ?? patient?.name ?? 'P'}
                          lastName={
                            appointment.patientLastName ?? patient?.lastName
                          }
                          size="md"
                          tone={patient?.isMinor ? 'violet' : 'brand'}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-slate-800">
                              {appointment.patientName
                                ? `${appointment.patientName} ${appointment.patientLastName ?? ''}`
                                : patient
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
                              {formatCi(
                                appointment.patientCiType ?? patient?.ciType,
                                appointment.patientCi ?? patient?.ci,
                              )}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Stethoscope className="h-3 w-3" />
                              {appointment.doctorLastName ?? doctor?.lastName
                                ? `Dr(a). ${
                                    appointment.doctorLastName ??
                                    doctor?.lastName
                                  }`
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
                            disabled={
                              !canManageAppointments || busyId === appointment.id
                            }
                            onClick={() =>
                              void changeStatus(
                                appointment,
                                'confirmada',
                                'Llegada del paciente confirmada.',
                              )
                            }
                          >
                            <Check className="h-3.5 w-3.5" />
                            Marcar presente
                          </Button>
                        ) : null}

                        {appointment.status === 'confirmada' ? (
                          <Button
                            size="sm"
                            variant="soft"
                            disabled={
                              !canManageAppointments || busyId === appointment.id
                            }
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
                            disabled={
                              !canManageAppointments || busyId === appointment.id
                            }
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

                        {['pendiente', 'confirmada', 'en_sala'].includes(
                          appointment.status,
                        ) ? (
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Marcar como no asistió"
                            aria-label="Marcar como no asistió"
                            disabled={
                              !canManageAppointments || busyId === appointment.id
                            }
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
                visibleAppointments.length,
                'paciente en la lista del día',
                'pacientes en la lista del día',
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Notificaciones de doctores"
              description="Avisos de cambios de orden y mensajes."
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
                const inConsultation =
                  statuses.find((item) => item.doctorId === doctor.id)
                    ?.inConsultation ?? false;
                const meta = doctorStatusMeta(inConsultation);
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
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card>
            <CardHeader
              title="Resumen del día"
              description={formatDate(date)}
              icon={<CalendarDays className="h-4 w-4" />}
            />
            <div className="grid grid-cols-2 gap-3 p-5 sm:p-6">
              {(
                ['pendiente', 'confirmada', 'en_sala', 'atendida'] as const
              ).map((status) => {
                const count = appointments.filter(
                  (appointment) => appointment.status === status,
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
