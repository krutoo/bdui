import { type FC, type ReactNode, useCallback, useContext, useEffect } from 'react';
import { BehaviorContext } from '@krutoo/bdui';
import styles from './button.m.css';

export interface ButtonProps {
  id?: string;
  command?: string;
  commandFor?: string;
  children?: ReactNode;
  disabled?: boolean | string;
}

export const Button: FC<ButtonProps> = ({ id, command, commandFor, children, disabled }) => {
  const { elements } = useContext(BehaviorContext);

  const handleClick = useCallback(() => {
    if (command && commandFor) {
      elements.get(commandFor)?.commands?.[command]?.();
    }
  }, [command, commandFor, elements]);

  useEffect(() => {
    if (!id) {
      return;
    }

    elements.set(id, {
      id,
      type: 'Button',
      commands: {
        click() {},
      },
    });

    return () => {
      elements.delete(id);
    };
  }, [id, elements]);

  return (
    <button
      type='button'
      className={styles.button}
      disabled={Boolean(disabled)}
      onClick={handleClick}
    >
      {children}
    </button>
  );
};

Button.displayName = 'Button';
