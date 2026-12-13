import React, { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { clsx } from 'clsx';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'safe' | 'ghost' | 'icon';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  href?: string;
}

export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, href, children, disabled, ...props }, ref) => {
    const baseClasses = variant === 'icon' ? 'btn-icon' : 'btn';
    
    let variantClass = '';
    if (variant === 'primary') variantClass = 'btn-primary';
    if (variant === 'secondary') variantClass = 'btn-secondary';
    if (variant === 'danger') variantClass = 'btn-danger';
    if (variant === 'safe') variantClass = 'btn-safe';
    if (variant === 'ghost') variantClass = 'btn-ghost';

    let sizeClass = '';
    if (size === 'sm') sizeClass = 'btn-sm';
    if (size === 'lg') sizeClass = 'btn-lg';

    const classes = clsx(baseClasses, variantClass, sizeClass, className);

    const content = (
      <>
        {isLoading && (
          <span
            className="animate-spin"
            style={{
              width: '18px', height: '18px',
              borderRadius: '50%',
              border: '2px solid rgba(255,255,255,0.3)',
              borderTopColor: 'currentColor',
              display: 'inline-block',
              marginRight: children && variant !== 'icon' ? '8px' : '0'
            }}
            aria-hidden
          />
        )}
        {children}
      </>
    );

    if (href) {
      return (
        <Link 
          to={href} 
          className={classes} 
          {...(props as any)} 
          ref={ref as any}
          aria-disabled={disabled || isLoading}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        ref={ref as any}
        className={classes}
        disabled={disabled || isLoading}
        aria-busy={isLoading}
        {...props}
      >
        {content}
      </button>
    );
  }
);

Button.displayName = 'Button';
