import { useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { useStableCallback } from '@krutoo/utils/react';
import { createStore } from '@krutoo/utils/store';
import { BehaviorContext } from '../context/behavior.ts';
import { FormContext } from '../context/form.ts';

export interface DOMCompatibleInputEvent {
  target: {
    value: string;
  };
}

export interface UseFormFieldOptions {
  id?: string;
  name?: string;
  defaultValue?: string;
}

export interface UseFormFieldReturn {
  value: string;
  handleChange: (event: DOMCompatibleInputEvent) => void;
}

/**
 * Returns interface to declare basic form field.
 * @param options Field options.
 * @returns Interface to declare basic form field.
 */
export function useFormField({ id, name, defaultValue }: UseFormFieldOptions): UseFormFieldReturn {
  const { elements } = useContext(BehaviorContext);
  const { registerField } = useContext(FormContext);

  const store = useMemo(
    () => createStore<{ value: string }>({ value: defaultValue ?? '' }),
    // eslint-disable-next-line @eslint-react/exhaustive-deps
    [],
  );

  const state = useSyncExternalStore(store.subscribe, store.get, store.get);

  const handleChange = useStableCallback((event: DOMCompatibleInputEvent): void => {
    store.set({ value: event.target.value });
  });

  // register form field if name is defined
  useEffect(() => {
    if (!name) {
      return;
    }

    return registerField({
      name,
      store,
    });
  }, [name, store, registerField]);

  // register element if id is defined
  useEffect(() => {
    if (!id) {
      return;
    }

    elements.set(id, {
      type: 'Form.Field',
      id,
      store,
      commands: {},
    });

    return () => {
      elements.delete(id);
    };
  }, [id, store, elements]);

  return {
    value: state.value,
    handleChange,
  };
}
