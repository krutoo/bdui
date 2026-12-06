const COMPARISON_OPERATORS = ['==', '!=', '>', '<', '>=', '<='];

export interface EvaluateScope {
  /**
   * Resolves identifier in the scope.
   * @param identifier Identifier.
   * @param notFound Value to return when identifier is not found.
   * @returns Found value or exactly `notFound`.
   */
  resolve(identifier: string, notFound: unknown): unknown;
}

export interface EvaluateOptions {
  scope?: EvaluateScope;
}

type ScopeStackSource =
  | {
      type: 'object';
      object: Record<string, unknown>;
    }
  | {
      type: 'scope';
      scope: EvaluateScope;
    };

const NOT_FOUND: unique symbol = Symbol('not-found');

export class ScopeStack implements EvaluateScope {
  static combine(...scopes: EvaluateScope[]): ScopeStack {
    return new ScopeStack(scopes.map(scope => ({ type: 'scope', scope })));
  }

  static fromObjects(...objects: Record<string, unknown>[]): ScopeStack {
    return new ScopeStack(objects.map(object => ({ type: 'object', object })));
  }

  protected sources: ScopeStackSource[];

  protected constructor(sources: ScopeStackSource[]) {
    this.sources = sources;
  }

  resolve(identifier: string, notFound: unknown): unknown {
    for (let i = 0; i < this.sources.length; i++) {
      const source = this.sources[i]!;

      switch (source.type) {
        case 'scope': {
          const resolved = source.scope.resolve(identifier, notFound);

          if (resolved !== notFound) {
            return resolved;
          }
          break;
        }
        case 'object': {
          if (Object.hasOwn(source.object, identifier)) {
            return source.object[identifier];
          }
          break;
        }
      }
    }

    return notFound;
  }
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
 * @param options.scope Scope including all available variables/functions.
 * @returns Evaluation result.
 *
 * @example
 * ```js
 * const result = evaluate('user.role || stubRole()', {
 *   scope: ScopeStack.fromObjects({
 *     user: { role: null },
 *     stubRole: () => 'guest',
 *   }),
 * });
 *
 * console.log(result); // 'guest'
 * ```
 */
export function evaluate(expression: string, options?: EvaluateOptions): unknown {
  const scope = options?.scope;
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

        const fn = scope?.resolve(token, NOT_FOUND);

        if (typeof fn !== 'function') {
          throw new Error(`Function "${token}" is not defined`);
        }

        return fn(...args);
      }

      if (!shouldEvaluate) {
        return undefined;
      }

      if (!scope) {
        throw new Error(`Variable "${token}" is not defined`);
      }

      const resolved = scope.resolve(token, NOT_FOUND);

      if (resolved === NOT_FOUND) {
        throw new Error(`Variable "${token}" is not defined`);
      }

      return resolved;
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
