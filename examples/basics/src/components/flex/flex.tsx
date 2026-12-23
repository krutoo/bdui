import type { FC, ReactNode } from 'react';

export interface FlexProps {
  grow?: boolean;
  direction?: 'row' | 'column';
  align?: 'start' | 'end' | 'center';
  justify?: 'start' | 'end' | 'center';
  gap?: `${number}px`;
  children?: ReactNode;
}

export const Flex: FC<FlexProps> = ({ grow, direction, gap, justify, children, align }) => {
  return (
    <div
      style={{
        display: 'flex',
        flexGrow: grow ? '1' : '0',
        flexDirection: direction,
        gap,
        alignItems:
          align === 'start'
            ? 'flex-start'
            : align === 'end'
              ? 'flex-end'
              : align === 'center'
                ? 'center'
                : undefined,
        justifyContent:
          justify === 'start'
            ? 'flex-start'
            : justify === 'end'
              ? 'flex-end'
              : justify === 'center'
                ? 'center'
                : undefined,
      }}
    >
      {children}
    </div>
  );
};

Flex.displayName = 'Flex';
