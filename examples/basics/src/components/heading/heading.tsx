import type { FC, ReactNode } from 'react';

export interface HeadingProps {
  level?: '1' | '2' | '3' | '4' | '5' | '6';
  children?: ReactNode;
}

export const Heading: FC<HeadingProps> = ({ level = '1', children }) => {
  const Tag: `h${NonNullable<HeadingProps['level']>}` = `h${level}`;

  return <Tag>{children}</Tag>;
};

Heading.displayName = 'Heading';
