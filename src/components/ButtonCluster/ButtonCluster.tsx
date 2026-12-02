import type React from 'react';
import Button, { type ButtonSize, type ButtonVariant } from '../Button/Button';

export interface ButtonClusterItem {
  id?: string;
  key?: string | number;
  label?: React.ReactNode;
  icon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onClick?: (e?: React.MouseEvent<HTMLButtonElement>) => void;
  isEnabled?: boolean;
  disabled?: boolean;
  pending?: boolean;
  isLoading?: boolean;
  title?: string;
  'aria-label'?: string;
  ariaLabel?: string;
  className?: string;
  variant?: ButtonVariant;
}

export interface ButtonClusterProps {
  buttons?: ButtonClusterItem[];
  items?: ButtonClusterItem[];
  size?: ButtonSize;
  variant?: ButtonVariant;
  className?: string;
}

export function ButtonCluster({
  buttons,
  items,
  size = 'sm',
  variant = 'tertiary',
  className = '',
}: ButtonClusterProps) {
  const buttonList = buttons ?? items ?? [];

  if (buttonList.length === 0) return null;

  return (
    <div
      data-testid="button-cluster"
      className={`inline-flex items-center sm:self-center ${className}`}
    >
      {buttonList.map((btn, index) => {
        const isFirst = index === 0;
        const isLast = index === buttonList.length - 1;
        const isMiddle = !isFirst && !isLast;

        let clusterClasses = '';
        if (buttonList.length > 1) {
          if (isFirst) {
            clusterClasses = 'rounded-l-xl rounded-r-none border-r-0';
          } else if (isLast) {
            clusterClasses = 'rounded-r-xl rounded-l-none';
          } else if (isMiddle) {
            clusterClasses = 'rounded-none border-r-0';
          }
        }

        const isDisabled =
          btn.isEnabled === false || Boolean(btn.disabled) || Boolean(btn.pending) || Boolean(btn.isLoading);
        const isPending = Boolean(btn.pending || btn.isLoading);
        const ariaLabelText =
          btn['aria-label'] ||
          btn.ariaLabel ||
          (typeof btn.label === 'string' ? btn.label : undefined);
        const titleText =
          btn.title ||
          ariaLabelText;

        return (
          <Button
            key={btn.key ?? btn.id ?? index}
            variant={btn.variant ?? variant}
            size={size}
            icon={btn.icon}
            rightIcon={btn.rightIcon}
            label={btn.label}
            onClick={btn.onClick}
            disabled={isDisabled}
            pending={isPending}
            aria-label={ariaLabelText}
            title={titleText}
            className={`${clusterClasses} ${btn.className ?? ''}`}
          />
        );
      })}
    </div>
  );
}

export default ButtonCluster;
