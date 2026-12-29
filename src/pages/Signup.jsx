import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { motion } from 'framer-motion';
import AuthLayout, { AuthField, FormError, PasswordField } from '../components/AuthLayout';
import { Spinner, useSeo } from '../components/ui';
import { emailError, newPasswordError } from '../lib/validate';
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
    else if (form.name.trim().length > 60) e.name = 'Name is too long.';
    if (emailError(form.email)) e.email = emailError(form.email);
    if (form.phone && !/^\d{10}$/.test(form.phone)) e.phone = 'Enter a valid 10-digit mobile number.';
    if (newPasswordError(form.password)) e.password = newPasswordError(form.password);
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
    if (res.success) navigate(location.state?.from === '/checkout' ? '/checkout' : '/', { replace: true }); // home, unless mid-checkout
    else setError(res.message);
  };

  const set = (name) => (e) => setForm({ ...form, [name]: name === 'phone' ? e.target.value.replace(/\D/g, '').slice(0, 10) : e.target.value });

  // 0–3: length, mixed letters and numbers, a symbol or 10+ characters.
  const pw = form.password;
  const strength = !pw ? 0 : Math.max(1, (pw.length >= 8) + (/[a-z]/i.test(pw) && /\d/.test(pw)) + (/[^a-z\d]/i.test(pw) || pw.length >= 10));
  const strengthLabel = ['', 'Weak', 'Good', 'Strong'][strength];

  return (
    <AuthLayout title="Join Caballero" subtitle="Save your addresses, follow every order and check out in seconds." image={EDITORIAL.evening} focus="50% 8%" quote="Style is a way to say who you are without having to speak.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <AuthField label="Full name" autoComplete="name" maxLength={60} value={form.name} onChange={set('name')} error={errors.name} />
        <AuthField label="Email" type="email" inputMode="email" autoComplete="email" maxLength={254} value={form.email} onChange={set('email')} error={errors.email} />
        <AuthField label="Mobile number (optional)" type="tel" inputMode="numeric" autoComplete="tel-national" value={form.phone} onChange={set('phone')} error={errors.phone} />
        <div>
          <PasswordField label="Password" autoComplete="new-password" maxLength={64} value={form.password} onChange={set('password')} error={errors.password} />
          <div className="mt-2 flex items-center gap-3" aria-live="polite">
            <div className="grid flex-1 grid-cols-3 gap-1.5">
              {[1, 2, 3].map((i) => (
                <span key={i} className="h-[3px] overflow-hidden bg-line">
                  <motion.span
                    className={`block h-full origin-left ${strength === 1 ? 'bg-mocha' : strength === 2 ? 'bg-champagne' : 'bg-espresso'}`}
                    initial={false}
                    animate={{ scaleX: strength >= i ? 1 : 0 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: strength >= i ? (i - 1) * 0.06 : 0 }}
                  />
                </span>
              ))}
            </div>
            <span className="whitespace-nowrap text-right text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-walnut">{strengthLabel || 'Min. 8 · letters + a number'}</span>
          </div>
        </div>
        <FormError>{error}</FormError>
        <button type="submit" disabled={busy} className="btn-dark !mt-6 w-full">{busy ? <Spinner /> : 'Create account'}</button>
        <p className="pt-2 text-center text-sm text-walnut">
          Already a member? <Link to="/login" state={location.state} replace className="font-semibold text-espresso underline underline-offset-4">Sign in</Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default Signup;
