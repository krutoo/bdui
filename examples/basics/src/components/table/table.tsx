import type { FC, ReactNode } from 'react';
import styles from './table.m.css';

export interface TableProps {
  children?: ReactNode;
}

export interface TableComponent extends FC<TableProps> {
  Head: FC<TableProps>;
  Body: FC<TableProps>;
  Row: FC<TableProps>;
  Cell: FC<TableProps>;
}

export const Table: TableComponent = ({ children }) => {
  return <table className={styles.table}>{children}</table>;
};

Table.displayName = 'Table';

export const TableHead: FC<TableProps> = ({ children }) => {
  return <thead className={styles.head}>{children}</thead>;
};

TableHead.displayName = 'Table.Head';

export const TableBody: FC<TableProps> = ({ children }) => {
  return <tbody className={styles.body}>{children}</tbody>;
};

TableBody.displayName = 'Table.Body';

export const TableRow: FC<TableProps> = ({ children }) => {
  return <tr className={styles.row}>{children}</tr>;
};

TableRow.displayName = 'Table.Row';

export const TableCell: FC<TableProps> = ({ children }) => {
  return <td className={styles.cell}>{children}</td>;
};

TableCell.displayName = 'Table.Cell';

Table.Head = TableHead;
Table.Body = TableBody;
Table.Row = TableRow;
Table.Cell = TableCell;
