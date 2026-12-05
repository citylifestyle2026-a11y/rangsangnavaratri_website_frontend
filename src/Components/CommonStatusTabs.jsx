/**
 * Configurable status filter tabs. The caller owns the statuses, counts,
 * filtering and loading state; this component only renders the controls.
 */
export default function CommonStatusTabs({
  tabs = [],
  value,
  onChange,
  loading = false,
  ariaLabel = "Filter by status",
  className = "commonStatusTabs",
  buttonClassName = "commonStatusTabs__button",
  activeClassName = "commonStatusTabs__button--active",
}) {
  return (
    <div className={className} role="tablist" aria-label={ariaLabel} aria-busy={loading || undefined}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={value === tab.value}
          className={`${buttonClassName}${value === tab.value ? ` ${activeClassName}` : ""}`}
          onClick={() => onChange(tab.value)}
          disabled={loading}
        >
          {tab.color && <span className="commonStatusTabs__dot" style={{ "--status-color": tab.color }} aria-hidden="true" />}
          <span>{tab.label}</span>
          {tab.count !== undefined && <span className="commonStatusTabs__count">{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}
