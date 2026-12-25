import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import AuthLayout from '../components/AuthLayout';
import { Spinner, useSeo } from '../components/ui';
import { EDITORIAL } from '../lib/images';

const Signup = () => {
  const { signup } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useSeo('Create account');

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address.';
    if (form.phone && !/^\d{10}$/.test(form.phone)) e.phone = 'Enter a valid 10-digit mobile number.';
    if (form.password.length < 6) e.password = 'Use at least 6 characters.';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    setError('');
    const res = await signup({ ...form, name: form.name.trim(), email: form.email.trim() });
    setBusy(false);
    if (res.success) navigate(location.state?.from || '/account', { replace: true });
    else setError(res.message);
  };

  const field = (name, label, props = {}) => (
    <label className="block">
      <span className="field-label">{label}</span>
      <input {...props} value={form[name]} onChange={(e) => setForm({ ...form, [name]: props.inputMode === 'numeric' ? e.target.value.replace(/\D/g, '').slice(0, 10) : e.target.value })} aria-invalid={!!errors[name]} className="field" />
      {errors[name] && <p className="field-error">{errors[name]}</p>}
    </label>
  );

  return (
    <AuthLayout eyebrow="Join Caballero" title="Create account" image={EDITORIAL.evening}>
      <form onSubmit={submit} className="space-y-7" noValidate>
        {field('name', 'Full name', { autoComplete: 'name' })}
        {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
        {field('phone', 'Mobile number (optional)', { inputMode: 'numeric', autoComplete: 'tel-national' })}
        {field('password', 'Password', { type: 'password', autoComplete: 'new-password' })}
        {error && <p className="border-l-2 border-mocha bg-sand/60 px-4 py-3 text-sm" role="alert">{error}</p>}
        <button type="submit" disabled={busy} className="btn-dark w-full">{busy ? <Spinner /> : 'Create account'}</button>
        <p className="text-center text-sm text-walnut">
          Already a member? <Link to="/login" state={location.state} className="font-semibold text-espresso underline underline-offset-4">Sign in</Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default Signup;
