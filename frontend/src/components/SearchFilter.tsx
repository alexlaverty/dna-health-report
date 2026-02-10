interface Props {
  search: string;
  onSearchChange: (v: string) => void;
  category: string;
  onCategoryChange: (v: string) => void;
  categories: string[];
  magnitudeFilter: string;
  onMagnitudeChange: (v: string) => void;
}

export function SearchFilter({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  categories,
  magnitudeFilter,
  onMagnitudeChange,
}: Props) {
  return (
    <div className="flex flex-wrap gap-3 mb-4">
      <input
        type="text"
        placeholder="Search genes, descriptions..."
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        className="flex-1 min-w-[200px] rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      />
      <select
        value={category}
        onChange={(e) => onCategoryChange(e.target.value)}
        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
      >
        <option value="">All Categories</option>
        {categories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <select
        value={magnitudeFilter}
        onChange={(e) => onMagnitudeChange(e.target.value)}
        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
      >
        <option value="all">All Impact</option>
        <option value="high">High Only (3+)</option>
        <option value="moderate">Moderate+ (2+)</option>
      </select>
    </div>
  );
}
