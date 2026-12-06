export default function Segmented({ label, options, value, onChange }) {
  return (
    <div className="segmented surface" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          className={`segment${o.id === value ? ' is-active' : ''}`}
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
