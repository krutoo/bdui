import { useContext, useEffect, useMemo } from 'react';
import type { Status } from '@krutoo/utils';
import { useLatestRef, useStableCallback } from '@krutoo/utils/react';
import { type Store, createStore } from '@krutoo/utils/store';
import type { CoreComponent } from '#types/core';
import { BehaviorContext } from '../../context/behavior.ts';
import { FormContext, type FormContextValue } from '../../context/form.ts';
import { useParamEval } from '../../hooks/use-param-eval.ts';
import { type RequestParamDefinition } from '../../types/http.ts';
import { buildRequest } from '../../utils/build-request.ts';
import type { FormProps } from './types.ts';

interface FormState {
  status: Status;
  error: string | null;
}

interface FieldEntry {
  id: string;
  name: string;
  store: Store<{ value: string }>;
}

/**
 * Form. Makes HTTP-request according to props by running `submit` command.
 * @param props Props.
 * @returns `ReactNode`.
 */
export const Form: CoreComponent<'Form', FormProps> = props => {
  const { id, children } = props;
  const propsRef = useLatestRef(props);
  const { elements, dependencies } = useContext(BehaviorContext);
  const evaluateParam = useParamEval();
  const { http } = dependencies;
  const { client } = http;
  const store = useMemo(() => createStore<FormState>({ status: 'initial', error: null }), []);
  const fields = useMemo(() => new Set<FieldEntry>(), []);

  const registerField = useStableCallback<FormContextValue['registerField']>(field => {
    const entry = {
      id: `${field.name}[${Math.random().toString(16).slice(2)}]`,
      ...field,
    };

    fields.add(entry);

    return () => {
      fields.delete(entry);
    };
  });

  const submit = useStableCallback(async () => {
    const { resource, method, params } = propsRef.current;

    if (!resource || store.get().status === 'pending') {
      return;
    }

    try {
      // @todo paramPath который имеет приоритет над name и в котором может быть `foo.bar[2].baz`
      const request = buildRequest(resource, {
        method,
        params: [
          {
            in: 'header',
            key: 'content-type',
            value: 'application/json',
          },
          ...[...fields].map<RequestParamDefinition>(field => ({
            in: 'body',
            key: field.name,
            value: field.store.get().value,
          })),
          ...(params?.map(evaluateParam) ?? []),
        ],
      });

      store.set({
        status: 'pending',
        error: null,
      });

      const response = await client.request(resource, request);

      if (!response.ok) {
        throw new Error(`Server respond with status ${response.status}`);
      }

      store.set({
        status: 'success',
        error: null,
      });

      const { onSubmitDone } = propsRef.current;

      if (onSubmitDone) {
        const command = elements.get(onSubmitDone);

        command?.commands?.run?.();
      }
    } catch (error) {
      const { onSubmitFail } = propsRef.current;

      store.set({
        status: 'failure',
        error: String(error),
      });

      if (onSubmitFail) {
        const command = elements.get(onSubmitFail);

        command?.commands?.run?.();
      }
    }
  });

  useEffect(() => {
    if (!id) {
      return;
    }

    elements.set(id, {
      type: 'Form',
      id,
      store,
      commands: {
        submit,
      },
    });

    return () => {
      elements.delete(id);
    };
  }, [id, store, submit, elements]);

  return <FormContext value={{ registerField }}>{children}</FormContext>;
};

Form.displayName = 'Form';
