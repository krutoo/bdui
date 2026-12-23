import type { FC, ReactNode } from 'react';

export interface LinkProps {
  href?: string;
  target?: string;
  children?: ReactNode;
}

export const Link: FC<LinkProps> = ({ href, target, children }) => {
  return (
    <a href={href} target={target}>
      {children}
    </a>
  );
};

Link.displayName = 'Link';
