const COMPARISON_OPERATORS = ['==', '!=', '>', '<', '>=', '<='];

export interface EvaluationContext {
  has: (identifier: string) => boolean;
  get: (identifier: string) => unknown;
}

export interface EvaluateOptions {
  context?: EvaluationContext;
}

/**
 * Utility function to create evaluation context from given source objects.
 * Every property of object will be available as variable in evaluated string.
 * @param sources Objects to search property by variable name.
 * @returns Context.
 */
export function createContextFromObjects(
  ...sources: Array<Record<string, unknown> | undefined | null>
): EvaluationContext {
  return {
    has(identifier) {
      for (let i = 0; i < sources.length; i++) {
        const source = sources[i];

        if (source && identifier in source) {
          return true;
        }
      }

      return false;
    },
    get(identifier) {
      for (let i = 0; i < sources.length; i++) {
        const source = sources[i]!;

        if (source && identifier in source) {
          return source[identifier];
        }
      }
    },
  };
}

/**
 * Evaluates expression.
 *
 * Supported features:
 * - logical operators: &&, ||, !, ();
 * - math operators: ==, !=, >, <, >=, <=;
 * - js compatible variable names;
 * - js function call syntax;
 * - js property access syntax (dots and brackets).
 *
 * @param expression Expression string.
 * @param options Options.
 * @param options.context Context object including all available variables/functions.
 * @returns Evaluation result.
 *
 * @example
 * ```js
 * const result = evaluate('user.role || stubRole()', {
 *   context: {
 *     user: { role: null },
 *     stubRole: () => 'guest',
 *   }
 * });
 *
 * console.log(result); // 'guest'
 * ```
 */
export function evaluate(expression: string, options?: EvaluateOptions): unknown {
  const context = options?.context;
  const tokens = tokenize(expression);
  let index = 0;

  const peek = () => tokens[index];
  const consume = () => tokens[index++];

  // 1. Логическое ИЛИ (||)
  const parseOr = (): unknown => {
    let result = parseAnd();

    while (peek() === '||') {
      consume();

      result = result || parseAnd();
    }

    return result;
  };

  // 2. Логическое И (&&)
  const parseAnd = (): unknown => {
    let result = parseComparison();

    while (peek() === '&&') {
      consume();

      result = result && parseComparison();
    }

    return result;
  };

  // 3. Сравнение (==, !=, >, <, >=, <=)
  const parseComparison = (): unknown => {
    let result = parseSum();

    while (COMPARISON_OPERATORS.includes(peek()!)) {
      const op = consume();
      const right = parseSum();

      if (op === '==') {
        result = result === right;
      } else if (op === '!=') {
        result = result !== right;
      } else if (op === '>') {
        result = (result as number) > (right as number);
      } else if (op === '<') {
        result = (result as number) < (right as number);
      } else if (op === '>=') {
        result = (result as number) >= (right as number);
      } else if (op === '<=') {
        result = (result as number) <= (right as number);
      }
    }

    return result;
  };

  // 4. Математика: Сложение и Вычитание (+, -)
  const parseSum = (): unknown => {
    let result = parseProduct();

    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseProduct();

      if (op === '+') {
        result = (result as number) + (right as number);
      }
      if (op === '-') {
        result = (result as number) - (right as number);
      }
    }

    return result;
  };

  // 5. Математика: Умножение и Деление (*, /)
  const parseProduct = (): unknown => {
    let result = parsePrimary();

    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parsePrimary();

      if (op === '*') {
        result = (result as number) * (right as number);
      }
      if (op === '/') {
        result = (result as number) / (right as number);
      }
    }

    return result;
  };

  // Вспомогательная функция для парсинга аргументов корневой функции
  const parseArguments = (): unknown[] => {
    consume(); // Пропускаем '('

    const args = [];

    if (peek() !== ')') {
      args.push(parseOr());

      while (peek() === ',') {
        consume(); // Пропускаем ','
        args.push(parseOr());
      }
    }

    consume(); // Пропускаем ')'

    return args;
  };

  // 6. Базовые элементы
  const parsePrimary = (): unknown => {
    const token = peek();

    if (!token) {
      throw new Error('Unexpected end of expression');
    }

    if (token === '!') {
      consume();

      return !parsePrimary();
    }

    if (token === '(') {
      consume();

      const result = parseOr();

      consume();

      return result;
    }

    if (token.startsWith('"') && token.endsWith('"')) {
      consume();

      return token.slice(1, -1);
    }

    if (/^\d+(?:\.\d+)?$/.test(token)) {
      consume();

      return Number(token);
    }

    if (token === 'true') {
      consume();

      return true;
    }
    if (token === 'false') {
      consume();

      return false;
    }

    // Обработка идентификаторов (Функции и свойства объектов)
    if (/^[a-zA-Z_$]\w*$/.test(token)) {
      consume(); // Забираем имя корневого элемента

      let currentResult;

      // Ситуация А: Это вызов корневой функции (следом идет скобка)
      if (peek() === '(') {
        const args = parseArguments();
        const fn = context?.get(token);

        if (typeof fn !== 'function') {
          throw new Error(`Function "${token}" is not defined`);
        }

        currentResult = fn(...args);
      }

      // Ситуация Б: Это обычная переменная или объект
      else {
        if (!context?.has(token)) {
          throw new Error(`Variable "${token}" is not defined`);
        }

        currentResult = context.get(token);
      }

      // После получения стартового значения (из функции или переменной)
      // мы можем читать его свойства через точку, если они есть
      while (peek() === '.') {
        consume(); // Пропускаем '.'
        const property = consume()!; // Забираем имя свойства

        if (!/^[a-zA-Z_]\w*$/.test(property)) {
          throw new Error(`Invalid property name: "${property}"`);
        }

        if (currentResult === null || currentResult === undefined) {
          throw new Error(`Cannot read property "${property}" of null/undefined`);
        }

        currentResult = currentResult[property];
      }

      return currentResult;
    }

    throw new Error(`Unexpected token: ${token}`);
  };

  return parseOr();
}

/**
 * Expression tokenizer.
 * @param expression Expression string.
 * @returns Token array.
 */
function tokenize(expression: string): string[] {
  const regex =
    /"[^"\\]*(\\.[^"\\]*)*"|\d+(?:\.\d+)?|&&|\|\||==|!=|>=|<=|[!(),><+\-*/.]|[a-zA-Z_$]\w*/g;

  return expression.match(regex) || [];
}
