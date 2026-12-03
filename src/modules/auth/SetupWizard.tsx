import { useEffect, useState, type SyntheticEvent } from 'react';
import { KeyRound, LoaderCircle, ShieldCheck, UserPlus } from 'lucide-react';
import { Alert, Button, Field, Input } from '../../components/ui';
import type { SetupResult } from '../../lib/types';
import { setSession } from './session';
import { createInitialAccounts, getSetupStatus } from './service';

interface AccountFields {
  name: string;
  lastName: string;
  ci: string;
  email: string;
  password: string;
  confirm: string;
}

const emptyAccount: AccountFields = {
  name: '',
  lastName: '',
  ci: '',
  email: '',
  password: '',
  confirm: '',
};

function validateAccount(account: AccountFields): string | null {
  if (
    !account.name.trim() ||
    !account.lastName.trim() ||
    !account.ci.trim() ||
    !account.email.trim()
  ) {
    return 'Completa todos los datos de la cuenta.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email)) {
    return 'Ingresa un correo válido.';
  }
  if (account.password.length < 8) {
    return 'La contraseña debe tener al menos 8 caracteres.';
  }
  if (account.password !== account.confirm) {
    return 'Las contraseñas no coinciden.';
  }
  return null;
}

export default function SetupWizard() {
  const [jefe, setJefe] = useState<AccountFields>(emptyAccount);
  const [withAdmin, setWithAdmin] = useState(true);
  const [admin, setAdmin] = useState<AccountFields>(emptyAccount);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SetupResult | null>(null);
  const [alreadyConfigured, setAlreadyConfigured] = useState(false);

  useEffect(() => {
    let active = true;
    getSetupStatus()
      .then((status) => {
        if (active && !status.required) setAlreadyConfigured(true);
      })
      .catch(() => {
        /* se valida de nuevo al enviar */
      });
    return () => {
      active = false;
    };
  }, []);

  function updateJefe(key: keyof AccountFields, value: string) {
    setJefe((current) => ({ ...current, [key]: value }));
  }

  function updateAdmin(key: keyof AccountFields, value: string) {
    setAdmin((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const jefeError = validateAccount(jefe);
    if (jefeError) {
      setError(jefeError);
      return;
    }

    if (withAdmin) {
      const adminError = validateAccount(admin);
      if (adminError) {
        setError(adminError);
        return;
      }
    }

    setLoading(true);
    try {
      const response = await createInitialAccounts({
        jefe: {
          name: jefe.name,
          lastName: jefe.lastName,
          ci: jefe.ci,
          email: jefe.email,
          password: jefe.password,
        },
        ...(withAdmin
          ? {
              admin: {
                name: admin.name,
                lastName: admin.lastName,
                ci: admin.ci,
                email: admin.email,
                password: admin.password,
              },
            }
          : {}),
      });
      setResult(response);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'No se pudo completar la configuración.',
      );
    } finally {
      setLoading(false);
    }
  }

  function continueToPanel() {
    if (!result) return;
    window.localStorage.removeItem('clinica.logged-out-at');
    setSession(result.user, result.token);
    window.location.href = '/dashboard';
  }

  if (result) {
    const accounts = [
      result.accounts.jefe,
      result.accounts.admin,
    ].filter(Boolean) as Array<{ name: string; email: string; recoveryCode: string }>;

    return (
      <div className="space-y-5">
        <Alert tone="success">
          Configuración completada. Entrega cada código de recuperación a su
          titular y guárdalo en un lugar seguro.
        </Alert>

        <div className="space-y-3">
          {accounts.map((account) => (
            <div
              key={account.email}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <p className="text-sm font-semibold text-slate-800">
                {account.name}
              </p>
              <p className="text-xs text-slate-500">{account.email}</p>
              <p className="mt-2 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                Código de recuperación
              </p>
              <p className="font-mono text-lg font-bold tracking-wider text-slate-900">
                {account.recoveryCode}
              </p>
            </div>
          ))}
        </div>

        <Alert tone="warning">
          Estos códigos no se vuelven a mostrar. Sin ellos, la recuperación se
          realiza mediante una solicitud al jefe del departamento.
        </Alert>

        <Button size="lg" className="w-full" onClick={continueToPanel}>
          Ir al panel del jefe
        </Button>
      </div>
    );
  }

  if (alreadyConfigured) {
    return (
      <div className="space-y-5">
        <Alert tone="info">
          La configuración inicial ya fue completada. Las cuentas privilegiadas
          se administran desde el panel del jefe.
        </Alert>
        <Button
          size="lg"
          className="w-full"
          onClick={() => {
            window.location.href = '/';
          }}
        >
          Ir al inicio de sesión
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          Configuración inicial
        </h2>
        <p className="mt-1.5 text-sm text-slate-500">
          Crea las cuentas privilegiadas una sola vez. No se guardan en el
          archivo <code>.env</code> ni en la consola del servidor.
        </p>
      </div>

      <section className="space-y-4 rounded-xl border border-slate-200 p-4">
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800">
          <ShieldCheck className="h-4 w-4 text-rose-500" />
          Jefe del departamento
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre" htmlFor="setup-jefe-name" required>
            <Input
              id="setup-jefe-name"
              value={jefe.name}
              onChange={(event) => updateJefe('name', event.target.value)}
              required
            />
          </Field>
          <Field label="Apellido" htmlFor="setup-jefe-lastname" required>
            <Input
              id="setup-jefe-lastname"
              value={jefe.lastName}
              onChange={(event) => updateJefe('lastName', event.target.value)}
              required
            />
          </Field>
          <Field label="Cédula" htmlFor="setup-jefe-ci" required>
            <Input
              id="setup-jefe-ci"
              value={jefe.ci}
              onChange={(event) => updateJefe('ci', event.target.value)}
              required
            />
          </Field>
          <Field
            label="Correo institucional"
            htmlFor="setup-jefe-email"
            required
          >
            <Input
              id="setup-jefe-email"
              type="email"
              value={jefe.email}
              onChange={(event) => updateJefe('email', event.target.value)}
              required
            />
          </Field>
          <Field label="Contraseña" htmlFor="setup-jefe-password" required>
            <Input
              id="setup-jefe-password"
              type="password"
              autoComplete="new-password"
              value={jefe.password}
              onChange={(event) => updateJefe('password', event.target.value)}
              required
            />
          </Field>
          <Field label="Confirmar contraseña" htmlFor="setup-jefe-confirm" required>
            <Input
              id="setup-jefe-confirm"
              type="password"
              autoComplete="new-password"
              value={jefe.confirm}
              onChange={(event) => updateJefe('confirm', event.target.value)}
              required
            />
          </Field>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-slate-200 p-4">
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <input
            type="checkbox"
            checked={withAdmin}
            onChange={(event) => setWithAdmin(event.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-brand-600"
          />
          Crear también la cuenta de administrador del departamento
        </label>

        {withAdmin ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre" htmlFor="setup-admin-name" required>
              <Input
                id="setup-admin-name"
                value={admin.name}
                onChange={(event) => updateAdmin('name', event.target.value)}
                required
              />
            </Field>
            <Field label="Apellido" htmlFor="setup-admin-lastname" required>
              <Input
                id="setup-admin-lastname"
                value={admin.lastName}
                onChange={(event) => updateAdmin('lastName', event.target.value)}
                required
              />
            </Field>
            <Field label="Cédula" htmlFor="setup-admin-ci" required>
              <Input
                id="setup-admin-ci"
                value={admin.ci}
                onChange={(event) => updateAdmin('ci', event.target.value)}
                required
              />
            </Field>
            <Field
              label="Correo institucional"
              htmlFor="setup-admin-email"
              required
            >
              <Input
                id="setup-admin-email"
                type="email"
                value={admin.email}
                onChange={(event) => updateAdmin('email', event.target.value)}
                required
              />
            </Field>
            <Field label="Contraseña" htmlFor="setup-admin-password" required>
              <Input
                id="setup-admin-password"
                type="password"
                autoComplete="new-password"
                value={admin.password}
                onChange={(event) =>
                  updateAdmin('password', event.target.value)
                }
                required
              />
            </Field>
            <Field
              label="Confirmar contraseña"
              htmlFor="setup-admin-confirm"
              required
            >
              <Input
                id="setup-admin-confirm"
                type="password"
                autoComplete="new-password"
                value={admin.confirm}
                onChange={(event) => updateAdmin('confirm', event.target.value)}
                required
              />
            </Field>
          </div>
        ) : null}
      </section>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <Alert tone="info">
        El asistente solo funciona mientras no exista ninguna cuenta de jefe o
        administrador. Después queda bloqueado permanentemente.
      </Alert>

      <Button type="submit" size="lg" className="w-full" disabled={loading}>
        {loading ? (
          <>
            <LoaderCircle className="h-4 w-4 animate-spin" />
            Creando cuentas...
          </>
        ) : (
          <>
            <UserPlus className="h-4 w-4" />
            Crear cuentas privilegiadas
          </>
        )}
      </Button>

      <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
        <KeyRound className="h-3.5 w-3.5" />
        Las contraseñas se guardan cifradas con bcrypt.
      </p>
    </form>
  );
}
