type Props = {
  filled?: boolean;
  className?: string;
};

/** Bookmark icon with outline (unsaved) and filled (saved) states. */
export function BookmarkIcon({ filled = false, className = 'h-4 w-4 shrink-0' }: Props) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill={filled ? 'currentColor' : 'none'}
      aria-hidden
    >
      <path
        d="M3.75 2.5h8.5v11.25L8 10.75l-4.25 3V2.5Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
    </svg>
  );
}
