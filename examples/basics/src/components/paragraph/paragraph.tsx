import type { FC, ReactNode } from 'react';

export interface ParagraphProps {
  children?: ReactNode;
}

export const Paragraph: FC<ParagraphProps> = ({ children }) => {
  return <p>{children}</p>;
};

Paragraph.displayName = 'Paragraph';
