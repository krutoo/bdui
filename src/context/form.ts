import { type Context, createContext } from 'react';
import type { Store } from '@krutoo/utils/store';

export interface FormFieldEntry {
  name: string;
  store: Store<{ value: string }>;
  checkValidity: () => boolean;
}

export interface FormContextValue {
  registerField: (field: FormFieldEntry) => () => void;
}

export const FormContext: Context<FormContextValue> = createContext<FormContextValue>({
  registerField: () => () => {},
});

FormContext.displayName = 'FormContext';
