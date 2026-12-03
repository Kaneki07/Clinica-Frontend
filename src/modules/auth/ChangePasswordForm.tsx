import { useState, type SyntheticEvent } from 'react';
import { KeyRound, LoaderCircle } from 'lucide-react';
import { Alert, Button, Card, CardHeader, Field, Input } from '../../components/ui';
import { changePassword } from './service';
import { setSession } from './session';

export default function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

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
      const response = await changePassword({ currentPassword, newPassword });
      setSession(response.user, response.token);
      window.location.href = '/dashboard';
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'No se pudo cambiar la contraseña.',
      );
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <CardHeader
          title="Cambiar contraseña"
          description="Tu cuenta usa una contraseña temporal. Define una nueva para continuar."
          icon={<KeyRound className="h-4 w-4" />}
        />
        <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
          <Field
            label="Contraseña actual"
            htmlFor="change-current"
            required
            hint="La contraseña temporal que te entregó el jefe del departamento."
          >
            <Input
              id="change-current"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
            />
          </Field>

          <Field
            label="Nueva contraseña"
            htmlFor="change-new"
            required
            hint="Mínimo 8 caracteres."
          >
            <Input
              id="change-new"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
            />
          </Field>

          <Field
            label="Confirmar contraseña"
            htmlFor="change-confirm"
            required
            error={
              confirmPassword && confirmPassword !== newPassword
                ? 'Las contraseñas no coinciden.'
                : undefined
            }
          >
            <Input
              id="change-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
          </Field>

          {error ? <Alert tone="danger">{error}</Alert> : null}

          <Button type="submit" className="w-full" loading={loading}>
            {loading ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Guardando...
              </>
            ) : (
              'Guardar nueva contraseña'
            )}
          </Button>
        </form>
      </Card>
    </div>
  );
}
