import {
  useEffect,
  useState,
  type SyntheticEvent,
} from 'react';
import {
  ArrowLeft,
  ClipboardList,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { Alert, Button, Field, Input } from '../../components/ui';
import { cn } from '../../lib/utils';
import type { Role } from '../../lib/types';
import {
  getSetupStatus,
  login,
  recoverPassword,
  requestPasswordRecovery,
} from './service';
import { setSession } from './session';

const roleOptions: Array<{
  value: Role;
  label: string;
  description: string;
  icon: typeof ShieldCheck;
}> = [
  {
    value: 'jefe',
    label: 'Jefe del departamento',
    description: 'Control total y cuentas',
    icon: ShieldCheck,
  },
  {
    value: 'admin',
    label: 'Departamento',
    description: 'Cuenta con permisos y cupo',
    icon: ShieldCheck,
  },
  {
    value: 'doctor',
    label: 'Doctor',
    description: 'Consulta del día',
    icon: Stethoscope,
  },
  {
    value: 'recepcion',
    label: 'Recepción',
    description: 'Confirma la asistencia',
    icon: ClipboardList,
  },
];

type Mode = 'login' | 'recover' | 'request';

export default function LoginForm() {
  const [mode, setMode] = useState<Mode>('login');
  const [role, setRole] = useState<Role>('admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [setupRequired, setSetupRequired] = useState(false);

  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [issuedRecoveryCode, setIssuedRecoveryCode] = useState<string | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    getSetupStatus()
      .then((status) => {
        if (active) setSetupRequired(status.required);
      })
      .catch(() => {
        /* el backend no está disponible */
      });
    return () => {
      active = false;
    };
  }, []);

  function changeMode(nextMode: Mode) {
    setMode(nextMode);
    setError(null);
    setNotice(null);
    setIssuedRecoveryCode(null);
    setRecoveryCode('');
    setNewPassword('');
    setConfirmPassword('');
  }

  function selectRole(nextRole: Role) {
    setRole(nextRole);
    setError(null);
  }

  async function handleLogin(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await login({ email, password, role });
      window.localStorage.removeItem('clinica.logged-out-at');
      setSession(response.user, response.token);
      window.location.href = response.user.mustChangePassword
        ? '/cambiar-contrasena'
        : '/dashboard';
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'No se pudo iniciar sesión.',
      );
      setLoading(false);
    }
  }

  async function handleRecover(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (newPassword.length < 8) {
      setError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    try {
      const response = await recoverPassword({
        email,
        recoveryCode,
        newPassword,
      });
      setIssuedRecoveryCode(response.recoveryCode);
      setNotice(response.message);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'No se pudo recuperar la contraseña.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleRequest(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const response = await requestPasswordRecovery(email);
      setNotice(response.message);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'No se pudo enviar la solicitud.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      {setupRequired ? (
        <Alert tone="warning">
          La clínica aún no tiene cuentas privilegiadas.{' '}
          <a className="font-semibold underline" href="/setup">
            Configura el jefe y el administrador aquí
          </a>
          .
        </Alert>
      ) : null}

      {mode !== 'login' ? (
        <button
          type="button"
          onClick={() => changeMode('login')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver al inicio de sesión
        </button>
      ) : null}

      {mode === 'login' ? (
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Acceso por rol
            </p>
            <div className="mt-3 grid gap-2">
              {roleOptions.map((option) => {
                const Icon = option.icon;
                const selected = role === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => selectRole(option.value)}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition',
                      selected
                        ? 'border-brand-500 bg-brand-50/70 ring-4 ring-brand-500/10'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
                    )}
                  >
                    <span
                      className={cn(
                        'grid h-9 w-9 shrink-0 place-items-center rounded-lg',
                        selected
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-100 text-slate-500',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-800">
                        {option.label}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {option.description}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'h-4 w-4 rounded-full border-2 transition',
                        selected
                          ? 'border-brand-600 bg-brand-600 ring-2 ring-brand-200'
                          : 'border-slate-300',
                      )}
                    />
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              El rol se valida con la cuenta registrada en el servidor. Las
              cuentas de doctor y recepción las crea el departamento.
            </p>
          </div>

          <div className="space-y-4">
            <Field label="Correo institucional" htmlFor="email" required>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nombre@clinica.hidalgo"
                required
              />
            </Field>

            <Field
              label="Contraseña"
              htmlFor="password"
              required
              hint="Usa la contraseña asignada a tu cuenta."
            >
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute top-1/2 right-2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  aria-label={
                    showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </Field>
          </div>

          {error ? <Alert tone="danger">{error}</Alert> : null}

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Verificando...
              </>
            ) : (
              'Iniciar sesión'
            )}
          </Button>

          <div className="flex flex-col items-center gap-2 text-center text-[11px]">
            <button
              type="button"
              onClick={() => changeMode('recover')}
              className="font-semibold text-brand-700 hover:underline"
            >
              Olvidé mi contraseña (tengo mi código de recuperación)
            </button>
            <button
              type="button"
              onClick={() => changeMode('request')}
              className="text-slate-500 hover:underline"
            >
              No tengo código: solicitar al jefe del departamento
            </button>
          </div>

          <p className="text-center text-[11px] leading-relaxed text-slate-400">
            Plataforma de uso interno del departamento de Historias Médicas.
            <br />
            El acceso está limitado a personal autorizado.
          </p>
        </form>
      ) : null}

      {mode === 'recover' ? (
        <form onSubmit={handleRecover} className="space-y-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Recuperar acceso
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Usa el código de recuperación que te entregó el jefe del
              departamento. No se envía nada por correo.
            </p>
          </div>

          {issuedRecoveryCode ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <p className="font-semibold">Nuevo código de recuperación</p>
              <p className="mt-1 font-mono text-base font-bold tracking-wider">
                {issuedRecoveryCode}
              </p>
              <p className="mt-1 text-xs">
                Guárdalo en un lugar seguro. No volverá a mostrarse.
              </p>
            </div>
          ) : null}

          {notice ? <Alert tone="success">{notice}</Alert> : null}
          {error ? <Alert tone="danger">{error}</Alert> : null}

          <Field label="Correo institucional" htmlFor="recover-email" required>
            <Input
              id="recover-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nombre@clinica.hidalgo"
              required
            />
          </Field>

          <Field
            label="Código de recuperación"
            htmlFor="recover-code"
            required
            hint="Formato XXXXX-XXXXX."
          >
            <Input
              id="recover-code"
              value={recoveryCode}
              onChange={(event) => setRecoveryCode(event.target.value)}
              placeholder="ABCDE-12345"
              autoComplete="off"
              required
            />
          </Field>

          <Field label="Nueva contraseña" htmlFor="recover-password" required>
            <Input
              id="recover-password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Mínimo 8 caracteres"
              required
            />
          </Field>

          <Field
            label="Confirmar contraseña"
            htmlFor="recover-confirm"
            required
            error={
              confirmPassword && confirmPassword !== newPassword
                ? 'Las contraseñas no coinciden.'
                : undefined
            }
          >
            <Input
              id="recover-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Repite la contraseña"
              required
            />
          </Field>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={loading || !!issuedRecoveryCode}
          >
            {loading ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Actualizando...
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4" />
                Cambiar contraseña
              </>
            )}
          </Button>

          {issuedRecoveryCode ? (
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => changeMode('login')}
            >
              Volver a iniciar sesión
            </Button>
          ) : null}
        </form>
      ) : null}

      {mode === 'request' ? (
        <form onSubmit={handleRequest} className="space-y-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Solicitar restablecimiento
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Si perdiste tu código, registra una solicitud. El jefe del
              departamento te entregará una contraseña temporal en persona.
            </p>
          </div>

          {notice ? <Alert tone="success">{notice}</Alert> : null}
          {error ? <Alert tone="danger">{error}</Alert> : null}

          <Field label="Correo institucional" htmlFor="request-email" required>
            <Input
              id="request-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nombre@clinica.hidalgo"
              required
            />
          </Field>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={loading}
          >
            {loading ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Enviando...
              </>
            ) : (
              'Registrar solicitud'
            )}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
