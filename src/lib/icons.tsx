import * as Icons from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export function ToolIcon({ name, className = 'w-5 h-5' }: { name: string; className?: string }) {
  const iconMap = Icons as unknown as Record<string, LucideIcon>;
  const Comp = iconMap[name] || Icons.Wrench;
  return <Comp className={className} aria-hidden="true" />;
}
