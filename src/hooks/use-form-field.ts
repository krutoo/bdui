import { useContext, useEffect } from 'react';
import { useStableCallback } from '@krutoo/utils/react';
import { type Store } from '@krutoo/utils/store';
import { FormContext } from '../context/form.ts';

export interface DOMCompatibleInputEvent {
  target: {
    value: string;
  };
}

export interface UseFormFieldOptions {
  name?: string;
  store: Store<{ value: string }>;
  checkValidity?: () => boolean;
}

/**
 * Returns true.
 * @returns True.
 */
function stubTrue() {
  return true;
}

/**
 * Returns interface to declare form field.
 * Should be used in custom field components to integrate them with `Form`.
 * @param options Field options.
 */
export function useFormField({ name, store, checkValidity = stubTrue }: UseFormFieldOptions): void {
  const { registerField } = useContext(FormContext);
  const stableCheckValidity = useStableCallback(checkValidity);

  useEffect(() => {
    if (!name) {
      return;
    }

    return registerField({
      name,
      store,
      checkValidity() {
        return stableCheckValidity();
      },
    });
  }, [name, store, registerField, stableCheckValidity]);
}
