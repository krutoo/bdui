import { type ReactNode, useCallback, useContext, useEffect, useMemo } from 'react';
import { BehaviorContext, useEvaluate } from '@krutoo/bdui';
import styles from './button.m.css';

export interface ButtonProps {
  id?: string;
  onClick?: string;
  command?: string;
  commandFor?: string;
  children?: ReactNode;
  disabled?: boolean | string;
}

export function Button({
  id,
  command,
  commandFor,
  onClick,
  children,
  disabled: disabledProp,
}: ButtonProps) {
  const { elements } = useContext(BehaviorContext);
  const evaluate = useEvaluate();

  const handleClick = useCallback(() => {
    if (command && commandFor) {
      elements.get(commandFor)?.commands?.[command]?.();
    }

    if (onClick) {
      elements.get(onClick)?.commands?.run?.();
    }
  }, [command, commandFor, onClick, elements]);

  useEffect(() => {
    if (!id) {
      return;
    }

    elements.set(id, {
      id,
      type: 'button',
      commands: {
        click() {},
      },
    });

    return () => {
      elements.delete(id);
    };
  }, [id, elements]);

  const disabled = useMemo<boolean>(() => {
    if (typeof disabledProp === 'string') {
      return Boolean(evaluate(disabledProp));
    }

    return Boolean(disabledProp);
  }, [disabledProp, evaluate]);

  return (
    <button type='button' className={styles.button} onClick={handleClick} disabled={disabled}>
      {children}
    </button>
  );
}

Button.displayName = 'Button';
