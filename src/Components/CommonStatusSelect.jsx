/**
 * Configurable compact status select. Status values and their presentation
 * classes come from the consuming page; no API or business rules live here.
 */
export default function CommonStatusSelect({
  value,
  options = [],
  onChange,
  disabled = false,
  loading = false,
  className = "commonStatusSelect",
  ariaLabel = "Change status",
}) {
  const selected = options.find((option) => option.value === value);
  const tone = selected?.className ? ` ${className}--${selected.className}` : "";

  return (
    <select
      className={`${className}${tone}`}
      value={value}
      onChange={onChange}
      disabled={disabled || loading}
      aria-label={ariaLabel}
      aria-busy={loading || undefined}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
