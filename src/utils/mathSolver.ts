export interface MathSolution {
  title: string;
  answer: string;
  rawResult: string;
}

type MathMode = 'hinglish' | 'english';

function formatNum(value: number): string {
  if (!Number.isFinite(value)) return 'Undefined';
  if (Math.abs(value) < 1e-12) return '0';
  const rounded = Math.round(value * 1e10) / 1e10;
  if (Number.isInteger(rounded)) return String(rounded);
  return parseFloat(rounded.toFixed(6)).toString();
}

function normalizeMathText(input: string): string {
  return input
    .trim()
    .replace(/×|·/g, '*')
    .replace(/÷/g, '/')
    .replace(/−|–|—/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/√\s*(\d+(?:\.\d+)?)/g, 'sqrt($1)')
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/π/g, 'pi')
    .replace(/=\s*\?$/g, '')
    .replace(/\?+$/g, '')
    .trim();
}

function stripPromptPrefix(input: string): string {
  return input
    .replace(
      /^(please\s+|can you\s+|solve\s+|calculate\s+|evaluate\s+|compute\s+|find\s+|what\s+is\s+|what's\s+|value\s+of\s+|kitna\s+hoga\s+|batao\s+|answer\s+of\s+)+/i,
      ''
    )
    .replace(/\s*(kitna\s+hota\s+hai|kitna\s+hoga|kya\s+hoga|solve\s+karo|batao|please)\s*$/i, '')
    .trim();
}

// =========================================================================
// SAFE RECURSIVE-DESCENT EXPRESSION PARSER (NO eval / NO new Function)
// =========================================================================
type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

function tokenize(expr: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/\d/.test(ch) || (ch === '.' && i + 1 < expr.length && /\d/.test(expr[i + 1]))) {
      let numStr = '';
      let dotCount = 0;
      while (i < expr.length && (/\d/.test(expr[i]) || expr[i] === '.')) {
        if (expr[i] === '.') {
          dotCount++;
          if (dotCount > 1) return null;
        }
        numStr += expr[i++];
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) return null;
      tokens.push({ type: 'num', value: val });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let id = '';
      while (i < expr.length && /[a-zA-Z]/.test(expr[i])) {
        id += expr[i++];
      }
      tokens.push({ type: 'ident', value: id.toLowerCase() });
      continue;
    }

    if ('+-*/^%!'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }

    return null;
  }

  return tokens;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

function safeEvaluate(rawExpr: string): { value: number; usedTrig: boolean } | null {
  const cleaned = rawExpr.replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;

  // Guard against overly verbose natural sentences
  const tokens = tokenize(cleaned);
  if (!tokens || tokens.length === 0) return null;

  // Allow only known constants/functions
  const allowedIdents = new Set([
    'sqrt',
    'cbrt',
    'abs',
    'round',
    'floor',
    'ceil',
    'sin',
    'cos',
    'tan',
    'log',
    'ln',
    'pi',
    'e',
    'pow',
    'min',
    'max',
  ]);
  for (const t of tokens) {
    if (t.type === 'ident' && !allowedIdents.has(t.value)) {
      return null;
    }
  }

  let pos = 0;
  let usedTrig = false;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === '+' || (peek() as { value: string }).value === '-')) {
      const op = (consume() as { value: string }).value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseUnary();
    while (
      peek()?.type === 'op' &&
      ['*', '/', '%'].includes((peek() as { value: string }).value)
    ) {
      const op = (consume() as { value: string }).value;
      const right = parseUnary();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('DIV_ZERO');
        left /= right;
      } else {
        if (right === 0) throw new Error('DIV_ZERO');
        left %= right;
      }
    }
    return left;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '-') {
      consume();
      return -parseUnary();
    }
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '+') {
      consume();
      return parseUnary();
    }
    return parsePower();
  }

  function parsePower(): number {
    let base = parsePostfix();
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
      consume();
      const exponent = parseUnary();
      base = Math.pow(base, exponent);
    }
    return base;
  }

  function parsePostfix(): number {
    let value = parsePrimary();
    while (peek()?.type === 'op' && (peek() as { value: string }).value === '!') {
      consume();
      value = factorial(value);
      if (!Number.isFinite(value)) throw new Error('INVALID_FACT');
    }
    return value;
  }

  function parsePrimary(): number {
    const token = peek();
    if (!token) throw new Error('UNEXPECTED_END');

    if (token.type === 'num') {
      consume();
      return token.value;
    }

    if (token.type === 'lparen') {
      consume();
      const val = parseExpression();
      if (peek()?.type !== 'rparen') throw new Error('MISSING_PAREN');
      consume();
      return val;
    }

    if (token.type === 'ident') {
      consume();
      if (token.value === 'pi') return Math.PI;
      if (token.value === 'e') return Math.E;

      if (peek()?.type !== 'lparen') throw new Error('EXPECTED_LPAREN');
      consume();
      const args: number[] = [];
      if (peek()?.type !== 'rparen') {
        args.push(parseExpression());
        while (peek()?.type === 'comma') {
          consume();
          args.push(parseExpression());
        }
      }
      if (peek()?.type !== 'rparen') throw new Error('MISSING_PAREN');
      consume();

      const a = args[0];
      switch (token.value) {
        case 'sqrt':
          if (args.length !== 1 || a < 0) throw new Error('INVALID_ARG');
          return Math.sqrt(a);
        case 'cbrt':
          if (args.length !== 1) throw new Error('INVALID_ARG');
          return Math.cbrt(a);
        case 'abs':
          if (args.length !== 1) throw new Error('INVALID_ARG');
          return Math.abs(a);
        case 'round':
          if (args.length !== 1) throw new Error('INVALID_ARG');
          return Math.round(a);
        case 'floor':
          if (args.length !== 1) throw new Error('INVALID_ARG');
          return Math.floor(a);
        case 'ceil':
          if (args.length !== 1) throw new Error('INVALID_ARG');
          return Math.ceil(a);
        case 'sin':
          if (args.length !== 1) throw new Error('INVALID_ARG');
          usedTrig = true;
          return Math.sin((a * Math.PI) / 180);
        case 'cos':
          if (args.length !== 1) throw new Error('INVALID_ARG');
          usedTrig = true;
          return Math.cos((a * Math.PI) / 180);
        case 'tan': {
          if (args.length !== 1) throw new Error('INVALID_ARG');
          usedTrig = true;
          const mod = ((a % 180) + 180) % 180;
          if (Math.abs(mod - 90) < 1e-9) throw new Error('TAN_UNDEFINED');
          return Math.tan((a * Math.PI) / 180);
        }
        case 'log':
          if (args.length !== 1 || a <= 0) throw new Error('INVALID_ARG');
          return Math.log10(a);
        case 'ln':
          if (args.length !== 1 || a <= 0) throw new Error('INVALID_ARG');
          return Math.log(a);
        case 'pow':
          if (args.length !== 2) throw new Error('INVALID_ARG');
          return Math.pow(args[0], args[1]);
        case 'min':
          if (args.length < 1) throw new Error('INVALID_ARG');
          return Math.min(...args);
        case 'max':
          if (args.length < 1) throw new Error('INVALID_ARG');
          return Math.max(...args);
        default:
          throw new Error('UNKNOWN_FN');
      }
    }

    throw new Error('UNEXPECTED_TOKEN');
  }

  try {
    const value = parseExpression();
    if (pos !== tokens.length || !Number.isFinite(value)) return null;
    return { value, usedTrig };
  } catch {
    return null;
  }
}

// =========================================================================
// PATTERN SOLVERS
// =========================================================================
function solvePercentage(text: string, mode: MathMode): MathSolution | null {
  // e.g. "20% of 450", "15 percent of 200"
  const m1 = text.match(/(-?\d+(?:\.\d+)?)\s*(?:%|percent)\s+of\s+(-?\d+(?:\.\d+)?)/i);
  if (m1) {
    const p = Number(m1[1]);
    const total = Number(m1[2]);
    const ans = (p / 100) * total;
    const ansStr = formatNum(ans);
    return {
      title: `Percentage Calculation (${p}% of ${total})`,
      rawResult: ansStr,
      answer:
        mode === 'hinglish'
          ? `Chalo step-by-step solve karte hain:\n\n### Step-by-Step Solution\n- **Formula:** \`(Percentage / 100) × Total\`\n- Step 1: \`(${p} / 100) × ${total}\`\n- Step 2: \`${formatNum(p / 100)} × ${total} = ${ansStr}\`\n\n**Final Answer: ${ansStr}**`
          : `Let's solve this step-by-step:\n\n### Step-by-Step Solution\n- **Formula:** \`(Percentage / 100) × Total\`\n- Step 1: \`(${p} / 100) × ${total}\`\n- Step 2: \`${formatNum(p / 100)} × ${total} = ${ansStr}\`\n\n**Final Answer: ${ansStr}**`,
    };
  }

  // e.g. "45 is what % of 90"
  const m2 = text.match(/(-?\d+(?:\.\d+)?)\s+is\s+what\s*(?:%|percent)\s+of\s+(-?\d+(?:\.\d+)?)/i);
  if (m2) {
    const part = Number(m2[1]);
    const whole = Number(m2[2]);
    if (whole === 0) return null;
    const pct = (part / whole) * 100;
    const pctStr = formatNum(pct);
    return {
      title: `Percentage Ratio (${part} of ${whole})`,
      rawResult: `${pctStr}%`,
      answer:
        mode === 'hinglish'
          ? `### Step-by-Step Solution\n- **Formula:** \`(Part / Whole) × 100\`\n- Step 1: \`(${part} / ${whole}) × 100\`\n- Step 2: \`${formatNum(part / whole)} × 100 = ${pctStr}%\`\n\n**Final Answer: ${pctStr}%**`
          : `### Step-by-Step Solution\n- **Formula:** \`(Part / Whole) × 100\`\n- Step 1: \`(${part} / ${whole}) × 100\`\n- Step 2: \`${formatNum(part / whole)} × 100 = ${pctStr}%\`\n\n**Final Answer: ${pctStr}%**`,
    };
  }

  return null;
}

function solveQuadratic(text: string, mode: MathMode): MathSolution | null {
  // Compact equation: e.g. "x^2-5x+6=0"
  const compact = text.replace(/\s+/g, '').toLowerCase();
  const eqParts = compact.split('=');
  if (eqParts.length !== 2) return null;
  if (!/x\^2/.test(compact)) return null;

  const lhs = eqParts[0];
  const rhs = eqParts[1];
  const rhsNum = safeEvaluate(rhs);
  if (!rhsNum) return null;

  // Parse ax^2 + bx + c on LHS
  const terms = lhs.replace(/-/g, '+-').split('+').filter(Boolean);
  let a = 0;
  let b = 0;
  let c = -rhsNum.value;

  for (const term of terms) {
    if (term.endsWith('x^2')) {
      const coeff = term.slice(0, -3);
      if (coeff === '' || coeff === '+') a += 1;
      else if (coeff === '-') a -= 1;
      else {
        const val = Number(coeff);
        if (!Number.isFinite(val)) return null;
        a += val;
      }
    } else if (term.endsWith('x')) {
      const coeff = term.slice(0, -1);
      if (coeff === '' || coeff === '+') b += 1;
      else if (coeff === '-') b -= 1;
      else {
        const val = Number(coeff);
        if (!Number.isFinite(val)) return null;
        b += val;
      }
    } else {
      const val = Number(term);
      if (!Number.isFinite(val)) return null;
      c += val;
    }
  }

  if (Math.abs(a) < 1e-12) return null;

  const d = b * b - 4 * a * c;
  const aS = formatNum(a);
  const bS = formatNum(b);
  const cS = formatNum(c);
  const dS = formatNum(d);

  if (d > 0) {
    const r1 = (-b + Math.sqrt(d)) / (2 * a);
    const r2 = (-b - Math.sqrt(d)) / (2 * a);
    const r1S = formatNum(r1);
    const r2S = formatNum(r2);
    return {
      title: `Quadratic Equation: ${text}`,
      rawResult: `x = ${r1S}, x = ${r2S}`,
      answer:
        mode === 'hinglish'
          ? `Standard form **ax² + bx + c = 0** ke hisaab se:\n\n### Step-by-Step Solution\n- Coefficients: \`a = ${aS}, b = ${bS}, c = ${cS}\`\n- Discriminant: \`D = b² - 4ac = (${bS})² - 4(${aS})(${cS}) = ${dS}\`\n- Since \`D > 0\`, **2 real and distinct roots** milenge.\n- Quadratic formula: \`x = (-b ± √D) / (2a)\`\n- \`x₁ = (${formatNum(-b)} + ${formatNum(Math.sqrt(d))}) / ${formatNum(2 * a)} = ${r1S}\`\n- \`x₂ = (${formatNum(-b)} - ${formatNum(Math.sqrt(d))}) / ${formatNum(2 * a)} = ${r2S}\`\n\n**Final Answer: x = ${r1S} or x = ${r2S}**`
          : `Using standard form **ax² + bx + c = 0**:\n\n### Step-by-Step Solution\n- Coefficients: \`a = ${aS}, b = ${bS}, c = ${cS}\`\n- Discriminant: \`D = b² - 4ac = (${bS})² - 4(${aS})(${cS}) = ${dS}\`\n- Since \`D > 0\`, there are **2 distinct real roots**.\n- Quadratic formula: \`x = (-b ± √D) / (2a)\`\n- \`x₁ = (${formatNum(-b)} + ${formatNum(Math.sqrt(d))}) / ${formatNum(2 * a)} = ${r1S}\`\n- \`x₂ = (${formatNum(-b)} - ${formatNum(Math.sqrt(d))}) / ${formatNum(2 * a)} = ${r2S}\`\n\n**Final Answer: x = ${r1S} or x = ${r2S}**`,
    };
  }

  if (Math.abs(d) < 1e-12) {
    const r = -b / (2 * a);
    const rS = formatNum(r);
    return {
      title: `Quadratic Equation: ${text}`,
      rawResult: `x = ${rS}`,
      answer:
        mode === 'hinglish'
          ? `### Step-by-Step Solution\n- Coefficients: \`a = ${aS}, b = ${bS}, c = ${cS}\`\n- Discriminant: \`D = b² - 4ac = 0\` (equal real roots)\n- Formula: \`x = -b / (2a) = ${formatNum(-b)} / ${formatNum(2 * a)} = ${rS}\`\n\n**Final Answer: x = ${rS}**`
          : `### Step-by-Step Solution\n- Coefficients: \`a = ${aS}, b = ${bS}, c = ${cS}\`\n- Discriminant: \`D = b² - 4ac = 0\` (one repeated real root)\n- Formula: \`x = -b / (2a) = ${formatNum(-b)} / ${formatNum(2 * a)} = ${rS}\`\n\n**Final Answer: x = ${rS}**`,
    };
  }

  const realPart = formatNum(-b / (2 * a));
  const imagPart = formatNum(Math.sqrt(Math.abs(d)) / (2 * a));
  return {
    title: `Quadratic Equation: ${text}`,
    rawResult: `x = ${realPart} ± ${imagPart}i`,
    answer:
      mode === 'hinglish'
        ? `### Step-by-Step Solution\n- Coefficients: \`a = ${aS}, b = ${bS}, c = ${cS}\`\n- Discriminant: \`D = b² - 4ac = ${dS}\` (\`D < 0\` → **complex roots**)\n- Quadratic formula: \`x = (${formatNum(-b)} ± √(${dS})) / ${formatNum(2 * a)}\`\n\n**Final Answer: x = ${realPart} + ${imagPart}i or ${realPart} - ${imagPart}i**`
        : `### Step-by-Step Solution\n- Coefficients: \`a = ${aS}, b = ${bS}, c = ${cS}\`\n- Discriminant: \`D = b² - 4ac = ${dS}\` (\`D < 0\` → **complex roots**)\n- Quadratic formula: \`x = (${formatNum(-b)} ± √(${dS})) / ${formatNum(2 * a)}\`\n\n**Final Answer: x = ${realPart} + ${imagPart}i or ${realPart} - ${imagPart}i**`,
  };
}

function solveLinear(text: string, mode: MathMode): MathSolution | null {
  const compact = text.replace(/\s+/g, '').toLowerCase();
  if (!compact.includes('=') || compact.includes('^2')) return null;

  // Match variable letter (x, y, z, a, n)
  const varMatch = compact.match(/[a-z]/);
  if (!varMatch) return null;
  const variable = varMatch[0];
  if (!/^[a-z0-9+\-./=]+$/.test(compact)) return null;

  // Ensure only one variable letter is used
  const allLetters = new Set(compact.match(/[a-z]/g) ?? []);
  if (allLetters.size !== 1) return null;

  const [lhs, rhs] = compact.split('=');
  if (!lhs || !rhs) return null;

  const parseLinearSide = (side: string): { coeff: number; constant: number } | null => {
    const terms = side.replace(/-/g, '+-').split('+').filter(Boolean);
    let coeff = 0;
    let constant = 0;
    for (const term of terms) {
      if (term.includes(variable)) {
        // Handle e.g. x/4, -x/2, 2x, -3x, x
        const divMatch = term.match(new RegExp(`^([+-]?\\d*(?:\\.\\d+)?)?${variable}/(-?\\d+(?:\\.\\d+)?)$`));
        if (divMatch) {
          const numRaw = divMatch[1];
          const num =
            !numRaw || numRaw === '+' ? 1 : numRaw === '-' ? -1 : Number(numRaw);
          const den = Number(divMatch[2]);
          if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
          coeff += num / den;
          continue;
        }
        const mulMatch = term.match(new RegExp(`^([+-]?\\d*(?:\\.\\d+)?)${variable}$`));
        if (!mulMatch) return null;
        const cRaw = mulMatch[1];
        const cVal = !cRaw || cRaw === '+' ? 1 : cRaw === '-' ? -1 : Number(cRaw);
        if (!Number.isFinite(cVal)) return null;
        coeff += cVal;
      } else {
        const res = safeEvaluate(term);
        if (!res) return null;
        constant += res.value;
      }
    }
    return { coeff, constant };
  };

  const L = parseLinearSide(lhs);
  const R = parseLinearSide(rhs);
  if (!L || !R) return null;

  const netCoeff = L.coeff - R.coeff;
  const netConst = R.constant - L.constant;
  if (Math.abs(netCoeff) < 1e-12) return null;

  const ans = netConst / netCoeff;
  const ansStr = formatNum(ans);

  return {
    title: `Linear Equation: ${text}`,
    rawResult: `${variable} = ${ansStr}`,
    answer:
      mode === 'hinglish'
        ? `Simple algebra rule: variables ek side aur numbers doosri side!\n\n### Step-by-Step Solution\n- Given: \`${text}\`\n- Step 1: \`${formatNum(netCoeff)}${variable} = ${formatNum(netConst)}\`\n- Step 2: Dono sides ko \`${formatNum(netCoeff)}\` se divide karo:\n  \`${variable} = ${formatNum(netConst)} / ${formatNum(netCoeff)} = ${ansStr}\`\n\n**Final Answer: ${variable} = ${ansStr}**`
        : `Isolate the variable on one side and constants on the other:\n\n### Step-by-Step Solution\n- Given: \`${text}\`\n- Step 1: \`${formatNum(netCoeff)}${variable} = ${formatNum(netConst)}\`\n- Step 2: Divide both sides by \`${formatNum(netCoeff)}\`:\n  \`${variable} = ${formatNum(netConst)} / ${formatNum(netCoeff)} = ${ansStr}\`\n\n**Final Answer: ${variable} = ${ansStr}**`,
  };
}

function solveGeometry(text: string, mode: MathMode): MathSolution | null {
  const lower = text.toLowerCase();

  // Circle area / circumference / perimeter
  const circleMatch = lower.match(/(area|circumference|perimeter)\s+of\s+(?:a\s+)?circle.*?(?:radius|r)\s*(?:=|is|of|:)?\s*(\d+(?:\.\d+)?)/);
  if (circleMatch) {
    const kind = circleMatch[1];
    const r = Number(circleMatch[2]);
    if (kind === 'area') {
      const val = formatNum(Math.PI * r * r);
      return {
        title: `Area of Circle (r = ${r})`,
        rawResult: `${val} sq units`,
        answer:
          mode === 'hinglish'
            ? `### Step-by-Step Solution\n- **Formula:** \`Area = π × r²\`\n- Step 1: \`π × ${r}² = 3.141593 × ${formatNum(r * r)}\`\n- Step 2: \`= ${val} sq units\`\n\n**Final Answer: ${val} sq units**`
            : `### Step-by-Step Solution\n- **Formula:** \`Area = π × r²\`\n- Step 1: \`π × ${r}² = 3.141593 × ${formatNum(r * r)}\`\n- Step 2: \`= ${val} sq units\`\n\n**Final Answer: ${val} sq units**`,
      };
    }
    const val = formatNum(2 * Math.PI * r);
    return {
      title: `Circumference of Circle (r = ${r})`,
      rawResult: `${val} units`,
      answer: `### Step-by-Step Solution\n- **Formula:** \`Circumference = 2 × π × r\`\n- Step 1: \`2 × 3.141593 × ${r} = ${val} units\`\n\n**Final Answer: ${val} units**`,
    };
  }

  // Square area / perimeter
  const squareMatch = lower.match(/(area|perimeter)\s+of\s+(?:a\s+)?square.*?(?:side|s|a)\s*(?:=|is|of|:)?\s*(\d+(?:\.\d+)?)/);
  if (squareMatch) {
    const kind = squareMatch[1];
    const s = Number(squareMatch[2]);
    const val = kind === 'area' ? formatNum(s * s) : formatNum(4 * s);
    const unit = kind === 'area' ? 'sq units' : 'units';
    const formula = kind === 'area' ? `side² = ${s}²` : `4 × side = 4 × ${s}`;
    return {
      title: `${kind === 'area' ? 'Area' : 'Perimeter'} of Square (side = ${s})`,
      rawResult: `${val} ${unit}`,
      answer: `### Step-by-Step Solution\n- **Formula:** \`${formula}\`\n\n**Final Answer: ${val} ${unit}**`,
    };
  }

  // Rectangle area / perimeter
  const rectMatch = lower.match(/(area|perimeter)\s+of\s+(?:a\s+)?rectangle.*?(\d+(?:\.\d+)?).*?(?:and|,|x|×|\s+breadth|\s+width|\s+b|\s+w)\s*(?:=|is|of|:)?\s*(\d+(?:\.\d+)?)/);
  if (rectMatch) {
    const kind = rectMatch[1];
    const l = Number(rectMatch[2]);
    const b = Number(rectMatch[3]);
    const val = kind === 'area' ? formatNum(l * b) : formatNum(2 * (l + b));
    const unit = kind === 'area' ? 'sq units' : 'units';
    const formula = kind === 'area' ? `l × b = ${l} × ${b}` : `2(l + b) = 2(${l} + ${b})`;
    return {
      title: `${kind === 'area' ? 'Area' : 'Perimeter'} of Rectangle (${l} × ${b})`,
      rawResult: `${val} ${unit}`,
      answer: `### Step-by-Step Solution\n- **Formula:** \`${formula}\`\n\n**Final Answer: ${val} ${unit}**`,
    };
  }

  // Triangle area
  const triMatch = lower.match(/area\s+of\s+(?:a\s+)?triangle.*?base\s*(?:=|is|of|:)?\s*(\d+(?:\.\d+)?).*?height\s*(?:=|is|of|:)?\s*(\d+(?:\.\d+)?)/);
  if (triMatch) {
    const base = Number(triMatch[1]);
    const height = Number(triMatch[2]);
    const val = formatNum(0.5 * base * height);
    return {
      title: `Area of Triangle (b = ${base}, h = ${height})`,
      rawResult: `${val} sq units`,
      answer: `### Step-by-Step Solution\n- **Formula:** \`Area = ½ × base × height\`\n- Step 1: \`0.5 × ${base} × ${height} = ${val} sq units\`\n\n**Final Answer: ${val} sq units**`,
    };
  }

  return null;
}

// =========================================================================
// PUBLIC ENTRY POINT
// =========================================================================
export function solveMathQuery(rawInput: string, mode: MathMode = 'hinglish'): MathSolution | null {
  const normalized = normalizeMathText(rawInput);
  if (!normalized || normalized.length > 140) return null;

  const stripped = stripPromptPrefix(normalized);

  // 1. Percentages
  const pct = solvePercentage(stripped, mode) || solvePercentage(normalized, mode);
  if (pct) return pct;

  // 2. Geometry
  const geom = solveGeometry(normalized, mode);
  if (geom) return geom;

  // 3. Quadratic equation
  const quad = solveQuadratic(stripped, mode);
  if (quad) return quad;

  // 4. Linear equation
  const lin = solveLinear(stripped, mode);
  if (lin) return lin;

  // 5. Direct arithmetic / trig / sqrt / power expression
  // Only match if expression contains at least one operator, function, or factorial
  const hasMathStructure = /[+\-*/^%!]|sqrt|cbrt|sin|cos|tan|log|ln|abs|round|floor|ceil|pow|min|max/i.test(stripped);
  if (!hasMathStructure) return null;

  // Reject normal English questions with hyphens or slashes like "OSI vs TCP/IP"
  if (/\b(vs|nmap|wireshark|tcp|ip|http|https|react|sql|python|linux|osi|html|css|js|c\+\+|dsa)\b/i.test(stripped)) {
    return null;
  }

  const evalRes = safeEvaluate(stripped);
  if (!evalRes) return null;

  const formatted = formatNum(evalRes.value);
  const trigNote = evalRes.usedTrig
    ? mode === 'hinglish'
      ? '\n- *Note: Trigonometric angles degrees mein calculate kiye gaye hain.*'
      : '\n- *Note: Trigonometric angles are evaluated in degrees.*'
    : '';

  return {
    title: `Instant Calculation: ${stripped}`,
    rawResult: formatted,
    answer:
      mode === 'hinglish'
        ? `Yeh raha instant step-by-step calculation:\n\n### Expression\n\`\`\`text\n${stripped} = ${formatted}\n\`\`\`${trigNote}\n\n**Final Answer: ${formatted}**`
        : `Here is the instant calculation:\n\n### Expression\n\`\`\`text\n${stripped} = ${formatted}\n\`\`\`${trigNote}\n\n**Final Answer: ${formatted}**`,
  };
}
