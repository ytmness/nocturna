/** Gold crescent-in-circle mark used as the Nocturna "O" / navbar icon. */
export function NocturnaMoonMark({
  className = "h-[1em] w-[1em]",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <circle
        cx="32"
        cy="32"
        r="29.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
      />
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M28 15.5c-9.1 0-16.5 7.4-16.5 16.5S18.9 48.5 28 48.5c2.1 0 4.1-.4 5.9-1.1C27.2 45.6 22.5 39.5 22.5 32c0-7.5 4.7-13.6 11.4-15.4-1.8-.7-3.8-1.1-5.9-1.1z"
      />
    </svg>
  );
}
