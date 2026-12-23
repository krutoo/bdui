import type { FC, ReactNode } from 'react';

export interface OptionProps {
  value?: string;
  children?: ReactNode;
}

export const Option: FC<OptionProps> = ({ value, children }) => {
  return <option value={value}>{children}</option>;
};

Option.displayName = 'Option';
