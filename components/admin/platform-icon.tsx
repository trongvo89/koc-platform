import { Music2, Youtube, Instagram, Facebook, Globe } from "lucide-react";

export function PlatformIcon({ platform, className }: { platform?: string | null; className?: string }) {
  const cls = className ?? "h-4 w-4";
  switch ((platform || "").toLowerCase()) {
    case "tiktok":
      return <Music2 className={cls} />;
    case "youtube":
      return <Youtube className={cls} />;
    case "instagram":
      return <Instagram className={cls} />;
    case "facebook":
      return <Facebook className={cls} />;
    default:
      return <Globe className={cls} />;
  }
}
