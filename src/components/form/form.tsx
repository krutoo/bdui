import { useContext, useEffect, useMemo } from 'react';
import type { Status } from '@krutoo/utils';
import { useLatestRef, useStableCallback } from '@krutoo/utils/react';
import { createStore } from '@krutoo/utils/store';
import { parseResponse } from '#shared/fetch';
import type { CoreComponent } from '#types/core';
import { BehaviorContext } from '../../context/behavior.ts';
import { FormContext, type FormContextValue, type FormFieldEntry } from '../../context/form.ts';
import { ParamPoolContext } from '../../context/param.ts';
import { useParamEval } from '../../hooks/use-param-eval.ts';
import { useParamPoolRoot } from '../../hooks/use-param-pool-root.ts';
import { type RequestParamDefinition } from '../../types/http.ts';
import { buildRequest } from '../../utils/build-request.ts';
import type { FormProps } from './types.ts';

interface FormState {
  status: Status;
  data: unknown;
  error: unknown;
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
  const store = useMemo(() => {
    return createStore<FormState>({
      status: 'initial',
      data: null,
      error: null,
    });
  }, []);
  const fields = useMemo(() => new Set<FormFieldEntry>(), []);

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
      for (const field of fields) {
        if (!field.checkValidity()) {
          return;
        }
      }

      const request = buildRequest(resource, {
        method,
        params: [
          ...[...fields].map<RequestParamDefinition>(field => ({
            // IMPORTANT: according to HTML form logic
            in: method?.toLowerCase() === 'get' ? 'query' : 'body',

            key: field.name,
            value: field.store.get().value,
          })),

          ...([...paramPool.items].map(evaluateParam) as RequestParamDefinition[]),

          ...(params?.map(evaluateParam) ?? []),
        ],
      });

      store.set({
        ...store.get(),
        status: 'pending',
        error: null,
      });

      const response = await client.fetch(request);

      if (!response.ok) {
        throw new Error(`Server respond with status ${response.status}`);
      }

      store.set({
        status: 'success',
        data: await parseResponse(response),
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
        data: null,
        error,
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

  const paramPool = useParamPoolRoot();

  return (
    <FormContext value={{ registerField }}>
      <ParamPoolContext value={paramPool.context}>{children}</ParamPoolContext>
    </FormContext>
  );
};

Form.displayName = 'Form';
