// Form rules shared by sign-in, sign-up and the owner login. server/validate.js mirrors them.
const EMAIL = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

export const emailError = (value) => {
  const v = String(value || '').trim();
  if (!v) return 'Please enter your email address.';
  if (v.length > 254 || v.includes('..') || !EMAIL.test(v)) return 'Enter a valid email address, e.g. name@gmail.com';
  return '';
};

// Signing in: older accounts may have short passwords, so only presence and a sane maximum.
export const passwordError = (value) => {
  if (!value) return 'Please enter your password.';
  if (value.length > 128) return 'Password is too long.';
  return '';
};

// Creating a password.
export const newPasswordError = (value) => {
  if (!value) return 'Please create a password.';
  if (/\s/.test(value)) return 'Password cannot contain spaces.';
  if (value.length < 8) return 'Use at least 8 characters.';
  if (value.length > 64) return 'Use 64 characters or fewer.';
  if (!/[a-z]/i.test(value) || !/\d/.test(value)) return 'Use letters and at least one number.';
  return '';
};
