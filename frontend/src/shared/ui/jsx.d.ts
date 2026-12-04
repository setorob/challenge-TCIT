// JSX types for the Material web components (React 19 passes these as element properties).
import type { DetailedHTMLProps, HTMLAttributes } from 'react';

type El<P = object> = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & P;
interface ButtonProps { disabled?: boolean; type?: 'submit' | 'button' | 'reset'; 'has-icon'?: boolean }
interface FieldProps { label?: string; value?: string; name?: string; disabled?: boolean; 'has-trailing-icon'?: boolean }

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'md-filled-button': El<ButtonProps>;
      'md-outlined-button': El<ButtonProps>;
      'md-text-button': El<ButtonProps>;
      'md-outlined-text-field': El<FieldProps>;
      'md-circular-progress': El<{ indeterminate?: boolean }>;
      'md-icon-button': El<{ disabled?: boolean; type?: 'submit' | 'button' | 'reset' }>;
      'md-icon': El;
    }
  }
}
