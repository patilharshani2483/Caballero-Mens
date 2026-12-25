import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import AuthLayout from '../components/AuthLayout';
import { Spinner, useSeo } from '../components/ui';

const Login = () => {
  const { login } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useSeo('Sign in');

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) { setError('Please enter your email and password.'); return; }
    setBusy(true);
    setError('');
    const res = await login(form.email.trim(), form.password);
    setBusy(false);
    if (res.success) navigate(location.state?.from || '/account', { replace: true });
    else setError(res.message);
  };

  return (
    <AuthLayout eyebrow="Welcome back" title="Sign in">
      <form onSubmit={submit} className="space-y-7" noValidate>
        <label className="block">
          <span className="field-label">Email</span>
          <input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="field" />
        </label>
        <label className="block">
          <span className="field-label">Password</span>
          <span className="relative block">
            <input type={show ? 'text' : 'password'} autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="field pr-12" />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-0 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center text-walnut">
              {show ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
            </button>
          </span>
        </label>
        {error && <p className="border-l-2 border-mocha bg-sand/60 px-4 py-3 text-sm" role="alert">{error}</p>}
        <button type="submit" disabled={busy} className="btn-dark w-full">{busy ? <Spinner /> : 'Sign in'}</button>
        <p className="text-center text-sm text-walnut">
          New to Caballero? <Link to="/signup" state={location.state} className="font-semibold text-espresso underline underline-offset-4">Create an account</Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default Login;
