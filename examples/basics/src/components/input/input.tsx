import { type FC, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { BehaviorContext, useFormField } from '@krutoo/bdui';
import { useStableCallback } from '@krutoo/utils/react';
import { createStore } from '@krutoo/utils/store';
import styles from './input.m.css';

export interface InputProps {
  id?: string;
  name?: string;
  defaultValue?: string;
  placeholder?: string;
  minLength?: string;
  maxLength?: string;
  disabled?: boolean | string;
  onChange?: string;
}

export const Input: FC<InputProps> = ({
  id,
  name,
  defaultValue,
  placeholder,
  disabled,
  minLength,
  maxLength,
  onChange,
}) => {
  const { elements } = useContext(BehaviorContext);

  const isInvalid = useStableCallback((value: string) => {
    if (minLength && value.length < Number(minLength)) {
      return true;
    }

    if (maxLength && value.length > Number(maxLength)) {
      return true;
    }

    return false;
  });

  const store = useMemo(() => {
    return createStore({ value: defaultValue ?? '', invalid: isInvalid(defaultValue ?? '') });
  }, []);

  const { value } = useSyncExternalStore(store.subscribe, store.get, store.get);

  const handleChange = useStableCallback((event: { target: { value: string } }) => {
    store.set({
      value: event.target.value,
      invalid: isInvalid(event.target.value),
    });

    if (onChange) {
      elements.get(onChange)?.commands.run?.();
    }
  });

  useFormField({
    name,
    store,
    checkValidity() {
      return !store.get().invalid;
    },
  });

  useEffect(() => {
    if (!id) {
      return;
    }

    elements.set(id, {
      id,
      type: 'Input',
      store,
      commands: {},
    });

    return () => {
      elements.delete(id);
    };
  }, [id, elements, store]);

  return (
    <input
      className={styles.input}
      type='text'
      value={value}
      defaultValue={defaultValue}
      placeholder={placeholder}
      disabled={Boolean(disabled)}
      onChange={handleChange}
    />
  );
};

Input.displayName = 'Input';
