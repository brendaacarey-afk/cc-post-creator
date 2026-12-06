import clsx from "clsx";
import { STATUS_LABEL, type PostStatus } from "@/lib/types";

const STYLE: Record<PostStatus, string> = {
  draft: "bg-oat-100 text-ink-600",
  in_review: "bg-indigo-100 text-indigo-700",
  approved: "bg-[#dcf2e3] text-[#1d6b3a]",
  changes_requested: "bg-orange-100 text-[#9a3c12]",
};

export function StatusPill({ status, className }: { status: PostStatus; className?: string }) {
  return (
    <span className={clsx("pill", STYLE[status], className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_LABEL[status]}
    </span>
  );
}
