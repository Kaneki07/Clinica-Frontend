import { useState, type SyntheticEvent } from 'react';
import {
  ClipboardList,
  Eye,
  EyeOff,
  LoaderCircle,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { Alert, Button, Field, Input } from '../../components/ui';
import { cn } from '../../lib/utils';
import type { Role } from '../../lib/types';
import { login } from './service';
import { setSession } from './session';

const roleOptions: Array<{
  value: Role;
  label: string;
  description: string;
  email: string;
  icon: typeof ShieldCheck;
}> = [
  {
    value: 'jefe',
    label: 'Jefe del departamento',
    description: 'Control total y cuentas',
    email: 'jefe@clinica.hidalgo',
    icon: ShieldCheck,
  },
  {
    value: 'admin',
    label: 'Departamento',
    description: 'Cuenta con permisos y cupo',
    email: 'admin@clinica.hidalgo',
    icon: ShieldCheck,
  },
  {
    value: 'doctor',
    label: 'Doctor',
    description: 'Consulta del día',
    email: '',
    icon: Stethoscope,
  },
  {
    value: 'recepcion',
    label: 'Recepción',
    description: 'Confirma la asistencia',
    email: '',
    icon: ClipboardList,
  },
];

export default function LoginForm() {
  const [role, setRole] = useState<Role>('admin');
  const [email, setEmail] = useState(roleOptions[0].email);
  const [password, setPassword] = useState('Admin1234!');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function selectRole(nextRole: Role) {
    setRole(nextRole);
    const option = roleOptions.find((item) => item.value === nextRole);
    if (option) setEmail(option.email);
    setError(null);
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await login({ email, password });
      window.localStorage.removeItem('clinica.logged-out-at');
      setSession(response.user, response.token);
      window.location.href = '/dashboard';
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'No se pudo iniciar sesión.',
      );
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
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
          El rol se valida con la cuenta registrada en el servidor. Las cuentas
          de doctor y recepción las crea Historias Médicas.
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
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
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

      <p className="text-center text-[11px] leading-relaxed text-slate-400">
        Plataforma de uso interno del departamento de Historias Médicas.
        <br />
        El acceso está limitado a personal autorizado.
      </p>
    </form>
  );
}
