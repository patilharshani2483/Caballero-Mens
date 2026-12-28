import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import AuthLayout, { AuthField, FormError, PasswordField } from '../components/AuthLayout';
import { Spinner, useSeo } from '../components/ui';

const Login = () => {
  const { login, adminLogin } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useSeo('Sign in');

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) { setError('Please enter your email and password.'); return; }
    setBusy(true);
    setError('');
    const id = form.email.trim();
    // A username (no @) is the store owner's login: send them straight to the admin panel.
    if (!id.includes('@')) {
      const admin = await adminLogin(id, form.password);
      setBusy(false);
      if (admin.success) navigate('/admin-portal', { replace: true });
      else setError('Invalid email or password.');
      return;
    }
    const res = await login(id, form.password);
    setBusy(false);
    if (res.success) navigate(location.state?.from === '/checkout' ? '/checkout' : '/', { replace: true }); // home, unless mid-checkout
    else setError(res.message);
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to track orders, use saved addresses and check out faster.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <AuthField label="Email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <PasswordField label="Password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <FormError>{error}</FormError>
        {error && form.email.trim() && !form.email.includes('@') && (
          <p className="text-sm text-walnut">
            Store owner? Sign in at the <Link to="/admin-portal" className="font-semibold text-espresso underline underline-offset-4">Owner Portal</Link> instead.
          </p>
        )}
        <button type="submit" disabled={busy} className="btn-dark !mt-6 w-full">{busy ? <Spinner /> : 'Sign in'}</button>
        <p className="pt-2 text-center text-sm text-walnut">
          New to Caballero? <Link to="/signup" state={location.state} replace className="font-semibold text-espresso underline underline-offset-4">Create an account</Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default Login;
