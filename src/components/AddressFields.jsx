/* eslint-disable react-refresh/only-export-components */
export const validateAddress = (a) => {
  const e = {};
  if (!a.fullName.trim()) e.fullName = 'Full name is required';
  if (!/^\d{10}$/.test(a.phone)) e.phone = 'Enter a valid 10-digit mobile number';
  if (!/^\d{6}$/.test(a.pincode)) e.pincode = 'Enter a valid 6-digit pincode';
  if (!a.address.trim()) e.address = 'Address is required';
  if (!a.city.trim()) e.city = 'City is required';
  if (!a.state.trim()) e.state = 'State is required';
  return e;
};

export const AddressFields = ({ value, onChange, errors }) => {
  const f = (name, label, props = {}) => (
    <label className={props.full ? 'sm:col-span-2' : ''}>
      <span className="field-label">{label}</span>
      <input
        value={value[name]}
        onChange={(e) => onChange(name, props.digits ? e.target.value.replace(/\D/g, '').slice(0, props.digits) : e.target.value)}
        inputMode={props.digits ? 'numeric' : undefined}
        autoComplete={props.auto}
        aria-invalid={!!errors[name]}
        className="field"
      />
      {errors[name] && <p className="field-error">{errors[name]}</p>}
    </label>
  );
  return (
    <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
      {f('fullName', 'Full name', { full: true, auto: 'name' })}
      {f('phone', 'Mobile number', { digits: 10, auto: 'tel-national' })}
      {f('pincode', 'Pincode', { digits: 6, auto: 'postal-code' })}
      {f('address', 'Flat, house no., building, street', { full: true, auto: 'street-address' })}
      {f('city', 'City / Town', { auto: 'address-level2' })}
      {f('state', 'State', { auto: 'address-level1' })}
    </div>
  );
};
