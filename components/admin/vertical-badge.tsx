import { Badge } from "@/components/ui/badge";
import type { Vertical } from "@/lib/types";

export function VerticalBadge({ v }: { v: Vertical }) {
  return (
    <Badge
      style={{ background: v.color ?? "#374151", color: "white", borderColor: "transparent" }}
      className="text-[10px] py-0 px-2"
    >
      {v.name}
    </Badge>
  );
}
