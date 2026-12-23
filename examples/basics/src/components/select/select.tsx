import {
  type FC,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';
import { BehaviorContext, useFormField } from '@krutoo/bdui';
import { useStableCallback } from '@krutoo/utils/react';
import { createStore } from '@krutoo/utils/store';
import styles from './select.m.css';

export interface SelectProps {
  id?: string;
  name?: string;
  defaultValue?: string;
  children?: ReactNode;
  disabled?: boolean | string;
}

export const Select: FC<SelectProps> = ({ id, name, defaultValue, children, disabled }) => {
  const { elements } = useContext(BehaviorContext);

  const store = useMemo(() => {
    return createStore({ value: defaultValue ?? '' });
  }, []);

  const { value } = useSyncExternalStore(store.subscribe, store.get, store.get);

  const handleChange = useStableCallback((event: { target: { value: string } }) => {
    store.set({ value: event.target.value });
  });

  useFormField({
    name,
    store,
  });

  useEffect(() => {
    if (!id) {
      return;
    }

    elements.set(id, {
      id,
      type: 'Select',
      store,
      commands: {},
    });

    return () => {
      elements.delete(id);
    };
  }, [id, elements, store]);

  const ref = useRef<HTMLSelectElement>(null);

  // select defines it default value by options so we need to sync it with store
  useEffect(() => {
    const element = ref.current;

    if (!element) {
      return;
    }

    store.set({
      value: element.value,
    });
  }, [store]);

  return (
    <select
      ref={ref}
      id={id}
      value={value}
      defaultValue={defaultValue}
      disabled={Boolean(disabled)}
      className={styles.select}
      onChange={handleChange}
    >
      {children}
    </select>
  );
};

Select.displayName = 'Select';
