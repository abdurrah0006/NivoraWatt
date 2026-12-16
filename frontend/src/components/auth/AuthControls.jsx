import { useId, useState } from 'react';
import { LogOut, ShieldCheck } from 'lucide-react';
import { SidebarLink } from '../layout/SidebarLink.jsx';
import { Button } from '../ui/Button.jsx';
import { FormField } from '../ui/FormField.jsx';
import { Modal } from '../ui/Modal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../hooks/useToast.js';

export function AuthControls({ compact = false, onNavigate, onAdmin }) {
  const { isAuthenticated, isAdmin, logout } = useAuth();
  const toast = useToast();

  const handleLogout = () => {
    onNavigate?.();
    logout();
    toast.info('Signed out');
  };

  return (
    <>
      {isAdmin ? (
        <SidebarLink label="Admin" icon={ShieldCheck} compact={compact} current />
      ) : (
        <SidebarLink label="Admin" icon={ShieldCheck} compact={compact} onNavigate={onAdmin} />
      )}
      {isAuthenticated && <SidebarLink label="Logout" icon={LogOut} compact={compact} onNavigate={handleLogout} />}
    </>
  );
}

export function AdminAccessDialog({ onClose }) {
  const { enableAdmin } = useAuth();
  const toast = useToast();
  const accessCodeId = useId();
  const [accessCode, setAccessCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await enableAdmin(accessCode);
      onClose();
      toast.success('Admin access enabled');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setAccessCode('');
      setSubmitting(false);
    }
  };

  return (
    <Modal open title="Admin access" description="Enter your access code to edit facility records and shared settings." onClose={onClose} size="sm" busy={submitting}>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <FormField id={accessCodeId} label="Admin access code" error={error}>
          <input
            id={accessCodeId} name="accessCode" type="password" autoComplete="current-password" className="input"
            value={accessCode} onChange={(event) => setAccessCode(event.target.value)} maxLength={128} required
            readOnly={submitting} aria-invalid={Boolean(error)} aria-describedby={error ? `${accessCodeId}-message` : undefined}
          />
        </FormField>
        <Button type="submit" loading={submitting} className="w-full">Enable admin access</Button>
      </form>
    </Modal>
  );
}
