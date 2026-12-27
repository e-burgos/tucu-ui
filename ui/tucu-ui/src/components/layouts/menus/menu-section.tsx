import { cn } from '../../../libs/cn';

export interface MenuSectionProps {
  name: string;
  /** Renders only the divider line, for collapsed rails */
  compact?: boolean;
  className?: string;
}

export function MenuSection({ name, compact, className }: MenuSectionProps) {
  return (
    <div
      role="separator"
      aria-label={name}
      data-tucu="nav-section"
      className={cn(
        'pointer-events-none flex w-full min-w-0 select-none items-center gap-2 px-[12px] pb-[2px] pt-[12px]',
        className
      )}
    >
      {!compact && (
        <span
          data-tucu="nav-section-label"
          className="truncate text-[10px] font-semibold uppercase leading-[14px] tracking-[0.08em] text-muted"
        >
          {name}
        </span>
      )}
      <span
        aria-hidden="true"
        data-tucu="nav-section-line"
        className="h-px flex-1 bg-border"
      />
    </div>
  );
}

export default MenuSection;
