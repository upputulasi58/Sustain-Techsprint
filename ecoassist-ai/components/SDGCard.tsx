export interface SDGCardProps {
  id: number;
  title: string;
  color: string;
}

export default function SDGCard({ id, title, color }: SDGCardProps) {
  return (
    <div
      className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-white shadow-sm"
      style={{ backgroundColor: color }}
    >
      <span className="font-bold">SDG {id}</span>
      <span>{title}</span>
    </div>
  );
}
