import type { MouseEvent, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import SpecularButton from '@/components/SpecularButton/SpecularButton';

interface CoralSpecularButtonProps {
  children: ReactNode;
  to?: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  size?: 'sm' | 'md' | 'lg';
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  className?: string;
  autoAnimate?: boolean;
}

/**
 * InternShield AI themed Signal Coral (#FF5A36) SpecularButton wrapper.
 * Blends seamlessly with the Warm Ivory (#FAF9F6) & Rich Charcoal (#18181B) palette.
 */
export function CoralSpecularButton({
  children,
  to,
  onClick,
  size = 'sm',
  type = 'button',
  disabled = false,
  className = '',
  autoAnimate = false,
}: CoralSpecularButtonProps) {
  const navigate = useNavigate();

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    onClick?.(event);
    if (to && !event.defaultPrevented) {
      navigate(to);
    }
  }

  return (
    <SpecularButton
      type={type}
      size={size}
      disabled={disabled}
      onClick={handleClick}
      radius={8}
      tint="#FF5A36"
      tintOpacity={1}
      textColor="#FFFFFF"
      lineColor="#FFF5F2"
      baseColor="#D84321"
      intensity={0.95}
      idleIntensity={0.3}
      shineSize={12}
      shineFade={36}
      thickness={1.4}
      glow={0.55}
      followMouse
      proximity={220}
      autoAnimate={autoAnimate}
      className={`font-semibold tracking-normal shadow-sm hover:brightness-[1.03] ${className}`}
      style={{ boxShadow: '0 6px 16px -8px rgba(255, 90, 54, 0.55)' }}
    >
      {children}
    </SpecularButton>
  );
}

