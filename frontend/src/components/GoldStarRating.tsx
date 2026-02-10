interface Props {
  stars: number;
}

export function GoldStarRating({ stars }: Props) {
  return (
    <span className="inline-flex items-center gap-0.5 text-sm" title={`${stars}/4 stars confidence`}>
      {[1, 2, 3, 4].map((i) => (
        <span key={i} className={i <= stars ? 'text-amber-400' : 'text-gray-300'}>
          &#9733;
        </span>
      ))}
    </span>
  );
}
