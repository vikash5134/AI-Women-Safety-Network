import React, { forwardRef } from 'react';
import { clsx } from 'clsx';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'neutral', children, ...props }, ref) => {
    let variantClass = '';
    switch (variant) {
      case 'neutral': variantClass = 'badge-neutral'; break;
      case 'accent': variantClass = 'badge-accent'; break;
      case 'success': variantClass = 'badge-success'; break;
      case 'warning': variantClass = 'badge-warning'; break;
      case 'danger': variantClass = 'badge-danger'; break;
      default: variantClass = 'badge-neutral';
    }

    const classes = clsx('badge', variantClass, className);

    return (
      <span ref={ref} className={classes} {...props}>
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';
