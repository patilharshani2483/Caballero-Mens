import { useState } from 'react';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { PageHeader, Reveal, Spinner, useSeo } from '../components/ui';

const DETAILS = [
  { Icon: MapPin, label: 'Visit us', value: '123 Fashion Street, Ring Road, Surat, Gujarat 395007' },
  { Icon: Phone, label: 'Call us', value: '+91 98765 43210', href: 'tel:+919876543210' },
  { Icon: Mail, label: 'Write to us', value: 'hello@caballerocasual.com', href: 'mailto:hello@caballerocasual.com' },
  { Icon: Clock, label: 'Store hours', value: 'Mon – Sat · 10:00 AM – 8:00 PM' },
];

const Contact = () => {
  useSeo('Contact', 'Get in touch with Caballero Casual — store visits, orders, sizing and styling advice.');
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [state, setState] = useState({ status: 'idle', message: '' });

  const submit = async (e) => {
    e.preventDefault();
    setState({ status: 'loading', message: '' });
    try {
      const res = await apiFetch('/contact', { method: 'POST', body: form });
      if (res.success) {
        setState({ status: 'done', message: res.message });
        setForm({ name: '', email: '', subject: '', message: '' });
      } else setState({ status: 'error', message: res.message || 'Please try again.' });
    } catch {
      setState({ status: 'error', message: 'We could not reach the server. Please email us directly.' });
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <main className="pb-24">
      <PageHeader eyebrow="Client care" title={['We are here', 'to help.']}>
        <p>Questions about sizing, an order, or a piece you have your eye on — write to us and a member of our team will respond within 24 hours.</p>
      </PageHeader>
      <div className="frame grid gap-16 border-t border-line pt-14 lg:grid-cols-12">
        <ul className="space-y-8 lg:col-span-4">
          {DETAILS.map(({ Icon, label, value, href }, i) => (
            <Reveal as="li" key={label} delay={i * 0.06} className="flex gap-5">
              <Icon size={18} strokeWidth={1.3} className="mt-1 shrink-0 text-mocha" />
              <div>
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.24em] text-walnut">{label}</p>
                {href ? <a href={href} className="mt-1.5 block text-espresso hover:text-mocha">{value}</a> : <p className="mt-1.5 text-espresso">{value}</p>}
              </div>
            </Reveal>
          ))}
        </ul>
        <form onSubmit={submit} className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:col-span-7 lg:col-start-6" noValidate>
          <label><span className="field-label">Name</span><input required value={form.name} onChange={set('name')} autoComplete="name" className="field" /></label>
          <label><span className="field-label">Email</span><input required type="email" value={form.email} onChange={set('email')} autoComplete="email" className="field" /></label>
          <label className="sm:col-span-2"><span className="field-label">Subject</span><input value={form.subject} onChange={set('subject')} className="field" /></label>
          <label className="sm:col-span-2"><span className="field-label">Message</span><textarea required rows={5} value={form.message} onChange={set('message')} className="field resize-none" /></label>
          <div className="sm:col-span-2">
            <button type="submit" disabled={state.status === 'loading'} className="btn-dark">{state.status === 'loading' ? <Spinner /> : 'Send message'}</button>
            {state.message && <p className={`mt-4 text-sm ${state.status === 'error' ? 'text-mocha' : 'text-walnut'}`} role="status">{state.message}</p>}
          </div>
        </form>
      </div>
    </main>
  );
};

export default Contact;
