import { useId, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../hooks/useToast.js';
import { Button } from '../ui/Button.jsx';
import { Card } from '../ui/Card.jsx';
import { CardHeader } from '../ui/CardHeader.jsx';
import { FormField } from '../ui/FormField.jsx';

const PASSWORD_FIELDS = [
  { name: 'currentPassword', label: 'Current password', autoComplete: 'current-password', maxLength: 128 },
  { name: 'newPassword', label: 'New password', autoComplete: 'new-password', maxLength: 72, minLength: 12 },
  { name: 'confirmation', label: 'Confirm new password', autoComplete: 'new-password', maxLength: 72 },
];

export function ChangePasswordCard() {
  const id = useId();
  const { changePassword, isAdmin } = useAuth();
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const { currentPassword, newPassword, confirmation } = Object.fromEntries(new FormData(form));
    setError('');
    setFieldErrors({});
    if (new TextEncoder().encode(newPassword).length > 72) {
      setFieldErrors({ newPassword: 'Use at most 72 UTF-8 bytes.' });
      form.elements.newPassword.focus();
      return;
    }
    if (newPassword !== confirmation) {
      setFieldErrors({ confirmation: 'The new passwords do not match.' });
      form.elements.confirmation.focus();
      return;
    }

    setPending(true);
    try {
      await changePassword(currentPassword, newPassword);
      form.reset();
      toast.success('Password changed');
    } catch (failure) {
      if (failure.code === 'INCORRECT_CURRENT_PASSWORD') {
        setFieldErrors({ currentPassword: failure.message });
        form.elements.currentPassword.focus();
      } else {
        setError(failure.message);
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <Card>
      <CardHeader title="Change password" subtitle={isAdmin ? 'Your password is also the code used to enable admin access.' : undefined} icon={KeyRound} />
      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <div className="grid gap-4 lg:grid-cols-3">
          {PASSWORD_FIELDS.map(({ name, label, ...attributes }) => {
            const fieldId = `${id}-${name}`;
            const fieldError = fieldErrors[name];
            const hint = name === 'newPassword' ? 'Use at least 12 characters.' : undefined;
            return (
              <FormField key={name} id={fieldId} label={label} error={fieldError} hint={hint}>
                <input id={fieldId} name={name} type="password" className={`input ${fieldError ? 'input-invalid' : ''}`}
                  required readOnly={pending} aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError || hint ? `${fieldId}-message` : undefined} {...attributes} />
              </FormField>
            );
          })}
        </div>
        {error && <p role="alert" className="form-error">{error}</p>}
        <div className="flex justify-end border-t border-line pt-4">
          <Button type="submit" loading={pending}>Change password</Button>
        </div>
      </form>
    </Card>
  );
}
