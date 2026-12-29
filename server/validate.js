// Same rules as src/lib/validate.js, enforced again on the server.
const EMAIL = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

const emailError = (value) => {
  const v = String(value || '').trim();
  if (!v) return 'Please enter your email address.';
  if (v.length > 254 || v.includes('..') || !EMAIL.test(v)) return 'Enter a valid email address, e.g. name@gmail.com';
  return '';
};
const passwordError = (value) => {
  if (typeof value !== 'string' || !value) return 'Please enter your password.';
  if (value.length > 128) return 'Password is too long.';
  return '';
};
const newPasswordError = (value) => {
  if (typeof value !== 'string' || !value) return 'Please create a password.';
  if (/\s/.test(value)) return 'Password cannot contain spaces.';
  if (value.length < 8) return 'Use at least 8 characters.';
  if (value.length > 64) return 'Use 64 characters or fewer.';
  if (!/[a-z]/i.test(value) || !/\d/.test(value)) return 'Use letters and at least one number.';
  return '';
};

module.exports = { emailError, passwordError, newPasswordError };
