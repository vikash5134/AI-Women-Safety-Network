import clsx from 'clsx';

interface SkeletonProps {
  className?: string;
  variant?: 'rect' | 'circle' | 'text';
  lines?: number;
}

export function Skeleton({ className, variant = 'rect', lines = 1 }: SkeletonProps) {
  if (variant === 'text') {
    return (
      <div className="space-y-2">
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={clsx('skeleton h-4', i === lines - 1 ? 'w-3/4' : 'w-full', className)}
          />
        ))}
      </div>
    );
  }
  if (variant === 'circle') {
    return <div className={clsx('skeleton rounded-full', className)} />;
  }
  return <div className={clsx('skeleton rounded-xl', className)} />;
}

export function ContactSkeleton() {
  return (
    <div className="glass-card p-4 flex items-center gap-4 animate-fade-in">
      <Skeleton variant="circle" className="w-12 h-12 flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}

export function CardSkeleton({ lines = 2 }: { lines?: number }) {
  return (
    <div className="glass-card p-4 space-y-3 animate-fade-in">
      <Skeleton className="h-5 w-2/3" />
      <Skeleton variant="text" lines={lines} />
    </div>
  );
}
