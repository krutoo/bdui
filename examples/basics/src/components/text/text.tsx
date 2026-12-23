import type { FC } from 'react';

export interface TextProps {
  color?: string;
  value?: string;
  bold?: boolean;
  italic?: boolean;
}

export const Text: FC<TextProps> = ({ value, color, bold, italic }) => {
  return (
    <span
      style={{
        color,
        fontWeight: bold ? 'bold' : undefined,
        fontStyle: italic ? 'italic' : undefined,
      }}
    >
      {value}
    </span>
  );
};

Text.displayName = 'Text';
