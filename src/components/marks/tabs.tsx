export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { key: T; label: string }[] }) {
  return (
    <div className="flex gap-2" role="group" aria-label="View">
      {items.map((t) => (
        <button
          key={t.key}
          type="button"
          aria-pressed={value === t.key}
          onClick={() => onChange(t.key)}
          className={`h-11 rounded-full border-2 px-5 font-semibold transition-colors ${value === t.key ? "border-ink bg-ink text-paper" : "border-ink/20 hover:border-ink"}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
