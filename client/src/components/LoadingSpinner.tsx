/**
 * Loading Spinner Component
 * Professional animated spinner with glass effect
 */

import React from 'react';
import { cn } from '../utils/cn';

interface LoadingSpinnerProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  className,
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  return (
    <div className={cn('flex items-center justify-center', className)}>
      <div
        className={cn(
          'animate-spin rounded-full border-2 border-t-primary border-r-transparent border-b-transparent',
          sizeClasses[size],
          'border-opacity-50'
        )}
      />
    </div>
  );
};