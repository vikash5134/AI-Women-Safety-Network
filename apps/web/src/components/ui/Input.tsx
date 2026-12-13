import React, { forwardRef, ReactNode } from 'react';
import { clsx } from 'clsx';
import { AlertTriangle } from 'lucide-react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  glass?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, leftIcon, rightIcon, glass = false, id, ...props }, ref) => {
    const inputId = id || Math.random().toString(36).substring(7);
    const errorId = `${inputId}-error`;
    const helperId = `${inputId}-helper`;

    const inputClasses = clsx(
      glass ? 'input-glass' : 'input',
      error && 'error',
      className
    );

    const wrapperStyle: React.CSSProperties = { position: 'relative' };
    const inputStyle: React.CSSProperties = {
      paddingLeft: leftIcon ? '40px' : '12px',
      paddingRight: rightIcon ? '40px' : '12px',
    };

    return (
      <div>
        {label && (
          <label className="label" htmlFor={inputId}>
            {label}
          </label>
        )}
        <div style={wrapperStyle}>
          {leftIcon && (
            <div
              style={{
                position: 'absolute', left: '14px', top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--color-text-tertiary)',
                pointerEvents: 'none',
                display: 'flex', alignItems: 'center'
              }}
            >
              {leftIcon}
            </div>
          )}
          
          <input
            ref={ref}
            id={inputId}
            className={inputClasses}
            style={inputStyle}
            aria-invalid={!!error}
            aria-describedby={error ? errorId : (helperText ? helperId : undefined)}
            {...props}
          />

          {rightIcon && (
            <div
              style={{
                position: 'absolute', right: '14px', top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--color-text-tertiary)',
                display: 'flex', alignItems: 'center'
              }}
            >
              {rightIcon}
            </div>
          )}
        </div>
        
        {error && (
          <p id={errorId} className="error-text" role="alert">
            <AlertTriangle style={{ width: '12px', height: '12px', flexShrink: 0 }} aria-hidden />
            {error}
          </p>
        )}
        
        {!error && helperText && (
          <p id={helperId} className="helper-text">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
