import { Loading03Icon } from "@hugeicons/core-free-icons";
import type { HugeiconsIconProps } from "@hugeicons/react";
import type React from "react";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";

export function Spinner({
  className,
  ...props
}: Omit<HugeiconsIconProps, "icon">): React.ReactElement {
  return (
    <Icon
      aria-hidden={false}
      aria-label="Loading"
      className={cn("animate-spin", className)}
      icon={Loading03Icon}
      role="status"
      {...props}
    />
  );
}
