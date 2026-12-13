export default function Loader({ label = 'Loading', full = false, small = false }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center justify-center gap-3 text-ink-mute ${full ? 'min-h-[60vh]' : small ? 'py-4' : 'py-16'}`}
    >
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-pine-600" />
      <span className="text-sm">{label}...</span>
    </div>
  );
}
