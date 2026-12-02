interface LogoProps {
  size?: 'sm' | 'lg';
}

export function Logo({ size = 'sm' }: LogoProps) {
  const isLarge = size === 'lg';
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={isLarge ? 38 : 26}
        height={isLarge ? 38 : 26}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="10" className="fill-blue-600 dark:fill-blue-500" />
        <circle cx="16.5" cy="16.5" r="7.5" stroke="white" strokeWidth="2.5" />
        <circle cx="16.5" cy="16.5" r="2.75" fill="white" />
        <path
          d="M22 22L27.5 27.5"
          stroke="white"
          strokeWidth="2.75"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-display font-bold tracking-tight text-slate-900 dark:text-white ${
          isLarge ? 'text-3xl sm:text-4xl' : 'text-lg'
        }`}
      >
        Niche<span className="text-blue-600 dark:text-blue-400">Scope</span>
      </span>
    </span>
  );
}
