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
 * Supported syntax:
 * - logical operators: &&, ||, !, ();
 * - math operators: ==, !=, >, <, >=, <=;
 * - js compatible variable names;
 * - js function call syntax;
 * - js property access with dots, brackets, and optional chaining (?.).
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
  const parseOr = (shouldEvaluate: boolean): unknown => {
    let result = parseAnd(shouldEvaluate);

    while (peek() === '||') {
      consume();

      const right = parseAnd(shouldEvaluate && !result);

      result = result || right;
    }

    return result;
  };

  // 2. Логическое И (&&)
  const parseAnd = (shouldEvaluate: boolean): unknown => {
    let result = parseComparison(shouldEvaluate);

    while (peek() === '&&') {
      consume();

      const right = parseComparison(shouldEvaluate && Boolean(result));

      result = result && right;
    }

    return result;
  };

  // 3. Сравнение (==, !=, >, <, >=, <=)
  const parseComparison = (shouldEvaluate: boolean): unknown => {
    let result = parseSum(shouldEvaluate);

    while (COMPARISON_OPERATORS.includes(peek()!)) {
      const op = consume();
      const right = parseSum(shouldEvaluate);

      if (!shouldEvaluate) {
        continue;
      }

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
  const parseSum = (shouldEvaluate: boolean): unknown => {
    let result = parseProduct(shouldEvaluate);

    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseProduct(shouldEvaluate);

      if (!shouldEvaluate) {
        continue;
      }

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
  const parseProduct = (shouldEvaluate: boolean): unknown => {
    let result = parsePrimary(shouldEvaluate);

    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parsePrimary(shouldEvaluate);

      if (!shouldEvaluate) {
        continue;
      }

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
  const parseArguments = (shouldEvaluate: boolean): unknown[] => {
    consume(); // Пропускаем '('

    const args = [];

    if (peek() !== ')') {
      args.push(parseOr(shouldEvaluate));

      while (peek() === ',') {
        consume(); // Пропускаем ','
        args.push(parseOr(shouldEvaluate));
      }
    }

    if (consume() !== ')') {
      throw new Error('Expected closing parenthesis ")"');
    }

    return args;
  };

  // 6. Унарный оператор и цепочка доступа к свойствам.
  const parsePrimary = (shouldEvaluate: boolean): unknown => {
    if (peek() === '!') {
      consume();
      const operand = parsePrimary(shouldEvaluate);

      return shouldEvaluate ? !operand : undefined;
    }

    let result = parseAtom(shouldEvaluate);
    let readProperty = shouldEvaluate;

    while (peek() === '.' || peek() === '[' || peek() === '?.') {
      const accessor = consume();

      if (accessor === '?.' && (result === null || result === undefined)) {
        readProperty = false;
        result = undefined;
      }

      let key: unknown;

      if (accessor === '[' || (accessor === '?.' && peek() === '[')) {
        if (accessor === '?.') {
          consume();
        }

        key = parseOr(readProperty);

        if (consume() !== ']') {
          throw new Error('Expected closing bracket "]"');
        }
      } else {
        const property = consume();

        if (!property || !/^[a-zA-Z_]\w*$/.test(property)) {
          throw new Error(`Invalid property name: "${property}"`);
        }

        key = property;
      }

      if (!readProperty) {
        continue;
      }

      if (typeof key !== 'string' && typeof key !== 'number') {
        throw new Error('Property key must be a string or a number');
      }

      if (result === null || result === undefined) {
        throw new Error(`Cannot read property "${key}" of null/undefined`);
      }

      result = (result as Record<string | number, unknown>)[key];
    }

    return result;
  };

  // 7. Литералы, переменные, вызовы функций и выражения в скобках.
  const parseAtom = (shouldEvaluate: boolean): unknown => {
    const token = consume();

    if (!token) {
      throw new Error('Unexpected end of expression');
    }

    if (token === '(') {
      const result = parseOr(shouldEvaluate);

      if (consume() !== ')') {
        throw new Error('Expected closing parenthesis ")"');
      }

      return result;
    }

    if (token.startsWith('"') && token.endsWith('"')) {
      return token.slice(1, -1);
    }

    if (/^\d+(?:\.\d+)?$/.test(token)) {
      return Number(token);
    }

    if (token === 'null') {
      return null;
    }

    if (token === 'true' || token === 'false') {
      return token === 'true';
    }

    if (/^[a-zA-Z_$]\w*$/.test(token)) {
      if (peek() === '(') {
        const args = parseArguments(shouldEvaluate);

        if (!shouldEvaluate) {
          return undefined;
        }

        const fn = context?.get(token);

        if (typeof fn !== 'function') {
          throw new Error(`Function "${token}" is not defined`);
        }

        return fn(...args);
      }

      if (!shouldEvaluate) {
        return undefined;
      }

      if (!context?.has(token)) {
        throw new Error(`Variable "${token}" is not defined`);
      }

      return context.get(token);
    }

    throw new Error(`Unexpected token: ${token}`);
  };

  return parseOr(true);
}

/**
 * Expression tokenizer.
 * @param expression Expression string.
 * @returns Token array.
 */
function tokenize(expression: string): string[] {
  const regex =
    /"[^"\\]*(\\.[^"\\]*)*"|\d+(?:\.\d+)?|&&|\|\||==|!=|>=|<=|\?\.|[!(),><+\-*/.[\]]|[a-zA-Z_$]\w*/g;

  return expression.match(regex) || [];
}
