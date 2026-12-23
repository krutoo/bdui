import type { FC, ReactNode } from 'react';
import styles from './layout.m.css';

export interface LayoutProps {
  children?: ReactNode;
}

export interface LayoutMainProps {
  children?: ReactNode;
}

export interface LayoutAsideProps {
  children?: ReactNode;
}

export interface LayoutComponent extends FC<LayoutProps> {
  Main: FC<LayoutMainProps>;
  Aside: FC<LayoutAsideProps>;
}

export const Layout: LayoutComponent = ({ children }) => {
  return <div className={styles.layout}>{children}</div>;
};

Layout.displayName = 'Layout';

export const LayoutMain: FC<LayoutMainProps> = ({ children }) => {
  return <div className={styles.main}>{children}</div>;
};

LayoutMain.displayName = 'Layout.MainColumn';

export const LayoutAside: FC<LayoutAsideProps> = ({ children }) => {
  return <div className={styles.aside}>{children}</div>;
};

LayoutAside.displayName = 'Layout.AsideColumn';

Layout.Main = LayoutMain;
Layout.Aside = LayoutAside;
