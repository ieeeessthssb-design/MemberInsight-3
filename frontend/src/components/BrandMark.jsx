import { cn } from "@/lib/utils";

export default function BrandMark({ className }) {
  return (
    <span className={cn("text-lg font-bold tracking-tight", className)}>
      Member<span className="text-primary">Insight</span>
    </span>
  );
}
