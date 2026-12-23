import type { FC, ReactNode } from 'react';
import styles from './widget.m.css';

export interface WidgetProps {
  children?: ReactNode;
}

export const Widget: FC<WidgetProps> = ({ children }) => {
  return <div className={styles.block}>{children}</div>;
};

Widget.displayName = 'Widget';
