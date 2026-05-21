import { Badge } from "@/components/ui/badge";
import { STATUS_COLORS, STATUS_LABELS, type CampaignKocStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function StatusBadge({ status, className }: { status: CampaignKocStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn(STATUS_COLORS[status], "border", className)}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}
