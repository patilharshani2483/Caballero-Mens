import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { AuthField, FormError, PasswordField } from '../components/AuthLayout';
import { Logo, Spinner, useSeo } from '../components/ui';
import { emailError, passwordError } from '../lib/validate';

const AdminLogin = () => {
  const { adminLogin } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  useSeo('Owner sign in');

  const check = (f = form) => ({ email: emailError(f.email), password: passwordError(f.password) });
  const update = (name) => (e) => {
    const next = { ...form, [name]: e.target.value };
    setForm(next);
    if (errors[name]) setErrors({ ...errors, [name]: check(next)[name] });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = check();
    setErrors(found);
    if (found.email || found.password) return;
    setError('');
    setLoading(true);
    const result = await adminLogin(form.email, form.password);
    setLoading(false);
    if (result.success) navigate('/admin-portal', { replace: true });
    else setError(result.message);
  };

  return (
    <main className="flex min-h-[100svh] items-center justify-center bg-ivory px-5 py-16">
      <div className="w-full max-w-md">
        <div className="mb-10 flex flex-col items-center text-center">
          <Link to="/" aria-label="Caballero Casual home"><Logo /></Link>
          <p className="eyebrow mt-10">Owner portal</p>
          <h1 className="display-md mt-3">Sign in to your store</h1>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 border border-line bg-white/50 p-6 sm:p-8">
          <AuthField label="Email" type="email" inputMode="email" autoComplete="username" maxLength={254} value={form.email} onChange={update('email')} onBlur={() => form.email && setErrors({ ...errors, email: emailError(form.email) })} error={errors.email} />
          <PasswordField label="Password" autoComplete="current-password" maxLength={128} value={form.password} onChange={update('password')} error={errors.password} />
          <FormError>{error}</FormError>
          <button id="admin-login-btn" type="submit" disabled={loading} className="btn-dark !mt-6 w-full">
            {loading ? <Spinner /> : 'Sign in'}
          </button>
        </form>

        <p className="mt-8 text-center">
          <Link to="/" className="link-line text-walnut hover:text-espresso">Back to the store</Link>
        </p>
      </div>
    </main>
  );
};

export default AdminLogin;
