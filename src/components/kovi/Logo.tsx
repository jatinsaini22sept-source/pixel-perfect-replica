export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="text-primary"
    >
      <circle cx="16" cy="7" r="3.4" fill="currentColor" />
      <circle cx="7" cy="23" r="2.6" fill="currentColor" opacity="0.85" />
      <circle cx="25" cy="21" r="2.1" fill="currentColor" opacity="0.7" />
      <circle cx="16" cy="17.5" r="1.5" fill="currentColor" opacity="0.5" />
      <path
        d="M16 10.4 8.6 20.6M16 10.4l8 8.6M9 22.4l14.2-1.1M16 9v7"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2 ${className ?? ""}`}>
      <Logo />
      <span className="text-[1.05rem] font-medium tracking-[0.3em] text-foreground">KOVI</span>
    </span>
  );
}
