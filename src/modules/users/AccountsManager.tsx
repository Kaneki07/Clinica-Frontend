import { useEffect, useMemo, useState, type SyntheticEvent } from 'react';
import {
  BadgeCheck,
  ClipboardList,
  Mail,
  ShieldCheck,
  Stethoscope,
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
import { ROLE_META, SPECIALTIES, formatDate, pluralize } from '../../lib/utils';
import type { Role, User } from '../../lib/types';
import { createUser, listUsers, setUserActive } from './service';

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
};

export default function AccountsManager() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<Notice>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function refresh() {
    setUsers(await listUsers());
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
      active: users.filter((candidate) => candidate.active).length,
    }),
    [users],
  );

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
    } catch {
      setNotice({
        tone: 'danger',
        message: 'No se pudo actualizar la cuenta.',
      });
    } finally {
      setBusyId(null);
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
            Cuentas y roles
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Solo Historias Médicas puede crear cuentas de doctores y recepción.
          </p>
        </div>
        <Button onClick={openForm}>
          <UserPlus className="h-4 w-4" />
          Crear cuenta
        </Button>
      </div>

      {notice ? <Alert tone={notice.tone}>{notice.message}</Alert> : null}

      <div className="grid gap-3 sm:grid-cols-3">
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
          description="Activa o desactiva el acceso del personal."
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
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  <th className="px-5 py-3 sm:px-6">Usuario</th>
                  <th className="px-4 py-3">Rol</th>
                  <th className="px-4 py-3">Área / Especialidad</th>
                  <th className="px-4 py-3">Cédula</th>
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
                        <span className="font-mono text-xs text-slate-600">
                          {candidate.ci}
                        </span>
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
                              disabled={busyId === candidate.id}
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
              label="Contraseña inicial"
              htmlFor="account-password"
              required
              error={errors.password}
              hint="Mínimo 8 caracteres. El usuario podrá usarla para iniciar sesión."
              className="sm:col-span-2"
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
                  {SPECIALTIES.map((specialty) => (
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
    </div>
  );
}
