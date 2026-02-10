interface Props {
  magnitude: number;
}

export function MagnitudeBadge({ magnitude }: Props) {
  const colors =
    magnitude >= 3
      ? 'bg-red-100 text-red-800 border-red-200'
      : magnitude === 2
        ? 'bg-amber-100 text-amber-800 border-amber-200'
        : magnitude === 1
          ? 'bg-green-100 text-green-800 border-green-200'
          : 'bg-gray-100 text-gray-600 border-gray-200';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${colors}`}
    >
      {magnitude}/6
    </span>
  );
}
