import { useEffect, useMemo, useState, type SyntheticEvent } from 'react';
import {
  BadgeCheck,
  ClipboardList,
  KeyRound,
  Mail,
  Settings2,
  ShieldCheck,
  Stethoscope,
  Tags,
  Trash2,
  UserPlus,
  Users,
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
  Modal,
  Select,
  Switch,
} from '../../components/ui';
import {
  PERMISSIONS,
  ROLE_META,
  SPECIALTIES,
  formatDate,
  pluralize,
} from '../../lib/utils';
import type {
  ClinicSettings,
  Permission,
  Role,
  Specialty,
  User,
} from '../../lib/types';
import { useSession } from '../auth/session';
import {
  createSpecialty,
  deleteSpecialty,
  listSpecialties,
} from '../specialties/service';
import {
  getSettings,
  updateSettings,
} from '../settings/service';
import { createUser, listUsers, setUserActive, updateUser } from './service';

type Notice = { tone: 'success' | 'danger'; message: string } | null;

type CreatableRole = Extract<Role, 'doctor' | 'recepcion'>;

const emptyForm = {
  role: 'doctor' as CreatableRole,
  name: '',
  lastName: '',
  ci: '',
  email: '',
  specialty: SPECIALTIES[0] as string,
  phone: '',
  password: '',
  patientLimit: '',
};

export default function AccountsManager() {
  const { user: currentUser } = useSession();
  const [users, setUsers] = useState<User[]>([]);
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [settings, setSettings] = useState<ClinicSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<Notice>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [permissionsTarget, setPermissionsTarget] = useState<User | null>(null);
  const [permissionDraft, setPermissionDraft] = useState<Permission[]>([]);
  const [limitDraft, setLimitDraft] = useState('');
  const [permissionsSaving, setPermissionsSaving] = useState(false);

  const [newSpecialty, setNewSpecialty] = useState('');
  const [specialtyBusy, setSpecialtyBusy] = useState(false);

  const [dailyDraft, setDailyDraft] = useState('');
  const [maxAdminsDraft, setMaxAdminsDraft] = useState('');
  const [settingsSaving, setSettingsSaving] = useState(false);

  async function refresh() {
    const [nextUsers, nextSpecialties, nextSettings] = await Promise.all([
      listUsers(),
      listSpecialties(),
      getSettings(),
    ]);
    setUsers(nextUsers);
    setSpecialties(nextSpecialties);
    setSettings(nextSettings);
    setDailyDraft(String(nextSettings.dailyPatientLimit));
    setMaxAdminsDraft(String(nextSettings.maxAdminAccounts));
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    refresh()
      .catch(() => {
        if (active) {
          setNotice({
            tone: 'danger',
            message: 'No se pudieron cargar las cuentas.',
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

  const stats = useMemo(
    () => ({
      doctors: users.filter((candidate) => candidate.role === 'doctor').length,
      reception: users.filter((candidate) => candidate.role === 'recepcion')
        .length,
      admins: users.filter(
        (candidate) => candidate.role === 'admin' && candidate.active,
      ).length,
      active: users.filter((candidate) => candidate.active).length,
    }),
    [users],
  );

  const specialtyOptions = useMemo(() => {
    const names = specialties.map((specialty) => specialty.name);
    return names.length > 0 ? names : [...SPECIALTIES];
  }, [specialties]);

  function update<K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: '' }));
  }

  function openForm() {
    setForm(emptyForm);
    setErrors({});
    setFormOpen(true);
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: Record<string, string> = {};
    if (!form.name.trim()) nextErrors.name = 'El nombre es obligatorio.';
    if (!form.lastName.trim())
      nextErrors.lastName = 'El apellido es obligatorio.';
    if (!form.ci.trim()) nextErrors.ci = 'La cédula es obligatoria.';
    if (!form.email.trim()) nextErrors.email = 'El correo es obligatorio.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = 'Ingresa un correo válido.';
    }
    if (form.role === 'doctor' && !form.specialty) {
      nextErrors.specialty = 'Selecciona una especialidad.';
    }
    if (form.password.length < 8) {
      nextErrors.password = 'La contraseña debe tener al menos 8 caracteres.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      await createUser({
        role: form.role,
        name: form.name,
        lastName: form.lastName,
        ci: form.ci,
        email: form.email,
        specialty: form.role === 'doctor' ? form.specialty : undefined,
        area: form.role === 'recepcion' ? 'Recepción' : undefined,
        phone: form.phone || undefined,
        password: form.password,
        patientLimit: form.patientLimit.trim()
          ? Number(form.patientLimit)
          : null,
      });
      await refresh();
      setNotice({
        tone: 'success',
        message: `Cuenta creada para ${form.name} ${form.lastName}.`,
      });
      setFormOpen(false);
      setForm(emptyForm);
    } catch (error) {
      setNotice({
        tone: 'danger',
        message:
          error instanceof Error
            ? error.message
            : 'No se pudo crear la cuenta.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(candidate: User, active: boolean) {
    setBusyId(candidate.id);
    try {
      await setUserActive(candidate.id, active);
      setUsers((current) =>
        current.map((item) =>
          item.id === candidate.id ? { ...item, active } : item,
        ),
      );
      setNotice({
        tone: 'success',
        message: active
          ? 'Cuenta activada.'
          : 'Cuenta desactivada. El usuario no podrá iniciar sesión.',
      });
    } catch (error) {
      setNotice({
        tone: 'danger',
        message:
          error instanceof Error
            ? error.message
            : 'No se pudo actualizar la cuenta.',
      });
    } finally {
      setBusyId(null);
    }
  }

  function openPermissions(candidate: User) {
    setPermissionsTarget(candidate);
    setPermissionDraft(candidate.permissions ?? []);
    setLimitDraft(
      candidate.patientLimit != null ? String(candidate.patientLimit) : '',
    );
  }

  function togglePermission(permission: Permission) {
    setPermissionDraft((current) =>
      current.includes(permission)
        ? current.filter((item) => item !== permission)
        : [...current, permission],
    );
  }

  async function savePermissions() {
    if (!permissionsTarget) return;
    setPermissionsSaving(true);
    try {
      await updateUser(permissionsTarget.id, {
        permissions: permissionDraft,
        patientLimit: limitDraft.trim() ? Number(limitDraft) : null,
      });
      await refresh();
      setNotice({
        tone: 'success',
        message: 'Permisos actualizados correctamente.',
      });
      setPermissionsTarget(null);
    } catch (error) {
      setNotice({
        tone: 'danger',
        message:
          error instanceof Error
            ? error.message
            : 'No se pudieron actualizar los permisos.',
      });
    } finally {
      setPermissionsSaving(false);
    }
  }

  async function addSpecialty(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newSpecialty.trim();
    if (!name) return;

    setSpecialtyBusy(true);
    try {
      await createSpecialty(name);
      setNewSpecialty('');
      await refresh();
      setNotice({ tone: 'success', message: 'Especialidad agregada.' });
    } catch (error) {
      setNotice({
        tone: 'danger',
        message:
          error instanceof Error
            ? error.message
            : 'No se pudo agregar la especialidad.',
      });
    } finally {
      setSpecialtyBusy(false);
    }
  }

  async function removeSpecialty(specialty: Specialty) {
    if (!window.confirm(`¿Desactivar la especialidad ${specialty.name}?`)) {
      return;
    }
    setSpecialtyBusy(true);
    try {
      await deleteSpecialty(specialty.id);
      await refresh();
      setNotice({ tone: 'success', message: 'Especialidad desactivada.' });
    } catch {
      setNotice({
        tone: 'danger',
        message: 'No se pudo desactivar la especialidad.',
      });
    } finally {
      setSpecialtyBusy(false);
    }
  }

  async function saveSettings(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setSettingsSaving(true);
    try {
      await updateSettings({
        dailyPatientLimit: Number(dailyDraft) || undefined,
        maxAdminAccounts: Number(maxAdminsDraft) || undefined,
      });
      await refresh();
      setNotice({
        tone: 'success',
        message: 'Configuración de la clínica actualizada.',
      });
    } catch (error) {
      setNotice({
        tone: 'danger',
        message:
          error instanceof Error
            ? error.message
            : 'No se pudo actualizar la configuración.',
      });
    } finally {
      setSettingsSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wide text-brand-700 uppercase">
            Administración
          </p>
          <h2 className="font-display mt-1 text-xl font-semibold text-slate-900">
            Cuentas, permisos y configuración
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Solo las cuentas administradoras pueden crear cuentas, habilitar
            permisos y ajustar los límites de la clínica.
          </p>
        </div>
        <Button onClick={openForm}>
          <UserPlus className="h-4 w-4" />
          Crear cuenta
        </Button>
      </div>

      {notice ? <Alert tone={notice.tone}>{notice.message}</Alert> : null}

      <div className="grid gap-3 sm:grid-cols-4">
        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 text-sky-700">
            <Stethoscope className="h-4 w-4" />
          </span>
          <div>
            <p className="font-display text-xl font-semibold text-slate-900">
              {stats.doctors}
            </p>
            <p className="text-xs text-slate-500">Doctores</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
            <ClipboardList className="h-4 w-4" />
          </span>
          <div>
            <p className="font-display text-xl font-semibold text-slate-900">
              {stats.reception}
            </p>
            <p className="text-xs text-slate-500">Recepción</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-700">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="font-display text-xl font-semibold text-slate-900">
              {stats.admins} / {settings?.maxAdminAccounts ?? 2}
            </p>
            <p className="text-xs text-slate-500">Administradores</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <BadgeCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="font-display text-xl font-semibold text-slate-900">
              {stats.active}
            </p>
            <p className="text-xs text-slate-500">Cuentas activas</p>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Usuarios del sistema"
          description="Activa cuentas y ajusta los permisos de cada rol."
          icon={<Users className="h-4 w-4" />}
          action={<Badge tone="violet">{pluralize(users.length, 'cuenta', 'cuentas')}</Badge>}
        />

        {loading ? (
          <div className="px-6 py-12 text-center text-sm text-slate-400">
            Cargando cuentas...
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="Sin cuentas registradas"
            description="Crea la primera cuenta de doctor o recepción."
            action={
              <Button size="sm" onClick={openForm}>
                <UserPlus className="h-4 w-4" />
                Crear cuenta
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  <th className="px-5 py-3 sm:px-6">Usuario</th>
                  <th className="px-4 py-3">Rol</th>
                  <th className="px-4 py-3">Área / Especialidad</th>
                  <th className="px-4 py-3">Límite</th>
                  <th className="px-4 py-3">Permisos</th>
                  <th className="px-4 py-3">Creado</th>
                  <th className="px-5 py-3 text-right sm:px-6">Acceso</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {users.map((candidate) => {
                  const meta = ROLE_META[candidate.role];
                  return (
                    <tr
                      key={candidate.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={candidate.name}
                            lastName={candidate.lastName}
                            size="sm"
                            tone={
                              candidate.role === 'doctor'
                                ? 'sky'
                                : candidate.role === 'recepcion'
                                  ? 'brand'
                                  : 'violet'
                            }
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800">
                              {candidate.name} {candidate.lastName}
                            </p>
                            <p className="inline-flex items-center gap-1 text-xs text-slate-500">
                              <Mail className="h-3 w-3" />
                              {candidate.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs text-slate-600">
                          {candidate.specialty ?? candidate.area ?? '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs text-slate-600">
                          {candidate.role === 'admin'
                            ? 'Sin límite'
                            : candidate.patientLimit != null
                              ? `${candidate.patientLimit} pacientes`
                              : 'Sin límite'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {candidate.role === 'admin' ? (
                          <Badge tone="violet">Todos</Badge>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openPermissions(candidate)}
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            {candidate.permissions.length} permisos
                          </Button>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs text-slate-500">
                          {formatDate(candidate.createdAt)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-[11px] font-medium text-slate-500">
                            {candidate.active ? 'Activa' : 'Inactiva'}
                          </span>
                          {candidate.role === 'admin' ? (
                            <ShieldCheck className="h-4 w-4 text-violet-500" />
                          ) : (
                            <Switch
                              checked={candidate.active}
                              onChange={(checked) =>
                                void toggleActive(candidate, checked)
                              }
                              label={`Acceso de ${candidate.name}`}
                              disabled={
                                busyId === candidate.id ||
                                candidate.id === currentUser?.id
                              }
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Límites de la clínica"
            description="Pacientes por día y cantidad máxima de administradores."
            icon={<Settings2 className="h-4 w-4" />}
          />
          <form onSubmit={saveSettings} className="space-y-4 p-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Pacientes por día"
                htmlFor="settings-daily"
                hint="Máximo de citas activas por fecha."
              >
                <Input
                  id="settings-daily"
                  type="number"
                  min={1}
                  value={dailyDraft}
                  onChange={(event) => setDailyDraft(event.target.value)}
                />
              </Field>
              <Field
                label="Máximo de administradores"
                htmlFor="settings-admins"
                hint="Solo personal del departamento."
              >
                <Input
                  id="settings-admins"
                  type="number"
                  min={1}
                  max={10}
                  value={maxAdminsDraft}
                  onChange={(event) => setMaxAdminsDraft(event.target.value)}
                />
              </Field>
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={settingsSaving}>
                Guardar configuración
              </Button>
            </div>
          </form>
        </Card>

        <Card>
          <CardHeader
            title="Especialidades"
            description="Se usan al crear pacientes y cuentas de doctores."
            icon={<Tags className="h-4 w-4" />}
          />
          <form
            onSubmit={addSpecialty}
            className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row sm:p-6"
          >
            <Input
              value={newSpecialty}
              onChange={(event) => setNewSpecialty(event.target.value)}
              placeholder="Ej. Nutrición"
              aria-label="Nueva especialidad"
            />
            <Button
              type="submit"
              loading={specialtyBusy}
              disabled={!newSpecialty.trim()}
            >
              Agregar
            </Button>
          </form>
          {specialties.length === 0 ? (
            <EmptyState
              icon={<Tags className="h-5 w-5" />}
              title="Sin especialidades"
              description="Agrega la primera especialidad de la clínica."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {specialties.map((specialty) => (
                <li
                  key={specialty.id}
                  className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6"
                >
                  <span className="text-sm text-slate-700">
                    {specialty.name}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    title="Desactivar especialidad"
                    aria-label={`Desactivar ${specialty.name}`}
                    disabled={specialtyBusy}
                    onClick={() => void removeSpecialty(specialty)}
                  >
                    <Trash2 className="h-4 w-4 text-rose-500" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Crear cuenta"
        description="La cuenta se crea activa y podrá iniciar sesión de inmediato."
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="account-form" loading={saving}>
              Crear cuenta
            </Button>
          </>
        }
      >
        <form id="account-form" onSubmit={handleSubmit} className="space-y-4">
          <Field label="Rol de la cuenta" htmlFor="account-role" required>
            <Select
              id="account-role"
              value={form.role}
              onChange={(event) =>
                update('role', event.target.value as CreatableRole)
              }
            >
              <option value="doctor">Doctor</option>
              <option value="recepcion">Recepción</option>
            </Select>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Nombre"
              htmlFor="account-name"
              required
              error={errors.name}
            >
              <Input
                id="account-name"
                value={form.name}
                onChange={(event) => update('name', event.target.value)}
                placeholder="Ej. Ana"
                invalid={!!errors.name}
              />
            </Field>
            <Field
              label="Apellido"
              htmlFor="account-lastname"
              required
              error={errors.lastName}
            >
              <Input
                id="account-lastname"
                value={form.lastName}
                onChange={(event) => update('lastName', event.target.value)}
                placeholder="Ej. Torres"
                invalid={!!errors.lastName}
              />
            </Field>
            <Field
              label="Cédula"
              htmlFor="account-ci"
              required
              error={errors.ci}
            >
              <Input
                id="account-ci"
                value={form.ci}
                onChange={(event) => update('ci', event.target.value)}
                placeholder="V-12345678"
                invalid={!!errors.ci}
              />
            </Field>
            <Field label="Teléfono" htmlFor="account-phone">
              <Input
                id="account-phone"
                value={form.phone}
                onChange={(event) => update('phone', event.target.value)}
                placeholder="0414-0000000"
              />
            </Field>
            <Field
              label="Correo institucional"
              htmlFor="account-email"
              required
              error={errors.email}
              className="sm:col-span-2"
            >
              <Input
                id="account-email"
                type="email"
                value={form.email}
                onChange={(event) => update('email', event.target.value)}
                placeholder="nombre@clinica.hidalgo"
                invalid={!!errors.email}
              />
            </Field>
            <Field
              label="Límite de pacientes"
              htmlFor="account-limit"
              hint="Vacío significa sin límite para esta cuenta."
            >
              <Input
                id="account-limit"
                type="number"
                min={0}
                value={form.patientLimit}
                onChange={(event) => update('patientLimit', event.target.value)}
                placeholder="Sin límite"
              />
            </Field>
            <Field
              label="Contraseña inicial"
              htmlFor="account-password"
              required
              error={errors.password}
              hint="Mínimo 8 caracteres."
            >
              <Input
                id="account-password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(event) => update('password', event.target.value)}
                placeholder="Contraseña segura"
                invalid={!!errors.password}
              />
            </Field>
            {form.role === 'doctor' ? (
              <Field
                label="Especialidad"
                htmlFor="account-specialty"
                required
                error={errors.specialty}
                className="sm:col-span-2"
              >
                <Select
                  id="account-specialty"
                  value={form.specialty}
                  onChange={(event) =>
                    update('specialty', event.target.value)
                  }
                  invalid={!!errors.specialty}
                >
                  {specialtyOptions.map((specialty) => (
                    <option key={specialty} value={specialty}>
                      {specialty}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-500 sm:col-span-2">
                Las cuentas de recepción se asignan automáticamente al área de
                Recepción.
              </div>
            )}
          </div>
        </form>
      </Modal>

      <Modal
        open={!!permissionsTarget}
        onClose={() => setPermissionsTarget(null)}
        title="Permisos de la cuenta"
        description={
          permissionsTarget
            ? `${permissionsTarget.name} ${permissionsTarget.lastName} · ${ROLE_META[permissionsTarget.role].label}`
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setPermissionsTarget(null)}
            >
              Cancelar
            </Button>
            <Button onClick={() => void savePermissions()} loading={permissionsSaving}>
              Guardar permisos
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field
            label="Límite de pacientes registrados"
            htmlFor="permission-limit"
            hint="Deja vacío para permitir registros ilimitados."
          >
            <Input
              id="permission-limit"
              type="number"
              min={0}
              value={limitDraft}
              onChange={(event) => setLimitDraft(event.target.value)}
              placeholder="Sin límite"
            />
          </Field>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-600">
              Permisos habilitados
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {PERMISSIONS.map((permission) => {
                const checked = permissionDraft.includes(permission.value);
                return (
                  <label
                    key={permission.value}
                    className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-white p-3 transition hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePermission(permission.value)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-slate-700">
                        {permission.label}
                      </span>
                      <span className="block text-[11px] text-slate-500">
                        {permission.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <Alert tone="warning">
            Desmarcar un permiso impide que la cuenta realice esa acción
            inmediatamente.
          </Alert>
        </div>
      </Modal>
    </div>
  );
}
