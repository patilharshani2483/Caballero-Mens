import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import AuthLayout, { AuthField, FormError, PasswordField } from '../components/AuthLayout';
import { Spinner, useSeo } from '../components/ui';
import { emailError, passwordError } from '../lib/validate';

const Login = () => {
  const { login, adminLogin } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useSeo('Sign in');

  const check = (f = form) => ({ email: emailError(f.email), password: passwordError(f.password) });
  const update = (name) => (e) => {
    const next = { ...form, [name]: e.target.value };
    setForm(next);
    if (errors[name]) setErrors({ ...errors, [name]: check(next)[name] }); // clear as soon as it is fixed
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = check();
    setErrors(found);
    if (found.email || found.password) return;
    setBusy(true);
    setError('');
    const email = form.email.trim();
    const res = await login(email, form.password);
    if (res.success) {
      setBusy(false);
      navigate(location.state?.from === '/checkout' ? '/checkout' : '/', { replace: true }); // home, unless mid-checkout
      return;
    }
    // Not a customer account: it may be the store owner's email.
    const admin = await adminLogin(email, form.password);
    setBusy(false);
    if (admin.success) navigate('/admin-portal', { replace: true });
    else setError(res.message || 'Invalid email or password.');
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to track orders, use saved addresses and check out faster.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <AuthField label="Email" type="email" inputMode="email" autoComplete="email" maxLength={254} value={form.email} onChange={update('email')} onBlur={() => form.email && setErrors({ ...errors, email: emailError(form.email) })} error={errors.email} />
        <PasswordField label="Password" autoComplete="current-password" maxLength={128} value={form.password} onChange={update('password')} error={errors.password} />
        <FormError>{error}</FormError>
        <button type="submit" disabled={busy} className="btn-dark !mt-6 w-full">{busy ? <Spinner /> : 'Sign in'}</button>
        <p className="pt-2 text-center text-sm text-walnut">
          New to Caballero? <Link to="/signup" state={location.state} replace className="font-semibold text-espresso underline underline-offset-4">Create an account</Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default Login;
