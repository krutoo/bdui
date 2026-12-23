import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { type FC, type RefObject, createRef, useContext } from 'react';
import { render } from '@testing-library/react';
import { BehaviorContext, type BehaviorContextValue, Param } from '../../../mod.ts';
import { BehaviorProvider } from '../../behavior-provider/mod.ts';
import { State } from '../state.tsx';

const ContextCapture: FC<{ ref: RefObject<BehaviorContextValue | null> }> = ({ ref }) => {
  const context = useContext(BehaviorContext);

  if (!Object.is(context, ref.current)) {
    ref.current = context;
  }

  return null;
};

describe('State', () => {
  test('should init undefined state', () => {
    const contextRef = createRef<BehaviorContextValue>();

    render(
      <BehaviorProvider>
        <State id='empty_state' />
        <ContextCapture ref={contextRef} />
      </BehaviorProvider>,
    );

    const element = contextRef.current?.elements.get('empty_state');

    assert.deepEqual(element?.store?.get(), undefined);
  });

  test('should init empty string state', () => {
    const contextRef = createRef<BehaviorContextValue>();

    render(
      <BehaviorProvider>
        <State id='empty_string_state'>
          <Param value='' />
        </State>
        <ContextCapture ref={contextRef} />
      </BehaviorProvider>,
    );

    const element = contextRef.current?.elements.get('empty_string_state');

    assert.deepEqual(element?.store?.get(), '');
  });

  test('should init string state', () => {
    const contextRef = createRef<BehaviorContextValue>();

    render(
      <BehaviorProvider>
        <State id='string_state'>
          <Param value='Hello, World!' />
        </State>
        <ContextCapture ref={contextRef} />
      </BehaviorProvider>,
    );

    const element = contextRef.current?.elements.get('string_state');

    assert.deepEqual(element?.store?.get(), 'Hello, World!');
  });

  test('should init integer state', () => {
    const contextRef = createRef<BehaviorContextValue>();

    render(
      <BehaviorProvider>
        <State id='int_state'>
          <Param value='123' type='int' />
        </State>
        <ContextCapture ref={contextRef} />
      </BehaviorProvider>,
    );

    const element = contextRef.current?.elements.get('int_state');

    assert.deepEqual(element?.store?.get(), 123);
  });

  test('should init float state', () => {
    const contextRef = createRef<BehaviorContextValue>();

    render(
      <BehaviorProvider>
        <State id='float_state'>
          <Param value='123.456' type='float' />
        </State>
        <ContextCapture ref={contextRef} />
      </BehaviorProvider>,
    );

    const element = contextRef.current?.elements.get('float_state');

    assert.deepEqual(element?.store?.get(), 123.456);
  });

  test('should init single property state', () => {
    const contextRef = createRef<BehaviorContextValue>();

    render(
      <BehaviorProvider>
        <State id='single_prop_state'>
          <Param path='counter' value='-10' type='int' />
        </State>
        <ContextCapture ref={contextRef} />
      </BehaviorProvider>,
    );

    const element = contextRef.current?.elements.get('single_prop_state');

    assert.deepEqual(element?.store?.get(), {
      counter: -10,
    });
  });

  test('should init complex state', () => {
    const contextRef = createRef<BehaviorContextValue>();

    render(
      <BehaviorProvider>
        <State id='complex_state'>
          <Param path='user.name' value='Jack' />
          <Param path='user.age' value='24' type='int' />
          <Param path='user.permissions[0]' value='create' />
          <Param path='user.permissions[1]' value='delete' />
          <Param path='user.permissions[2]' value='update' />
        </State>
        <ContextCapture ref={contextRef} />
      </BehaviorProvider>,
    );

    const element = contextRef.current?.elements.get('complex_state');

    assert.deepEqual(element?.store?.get(), {
      user: {
        name: 'Jack',
        age: 24,
        permissions: ['create', 'delete', 'update'],
      },
    });
  });
});
