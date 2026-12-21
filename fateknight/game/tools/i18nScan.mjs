// FATEKNIGHT two-language support: finds the Thai text literals of a TypeScript source file.
// One scanner, two users, so they can never disagree on what a key is:
//   - tools/i18n-extract.mjs  lists every key for translation (all source folders)
//   - vite.config.ts           wraps the literals of presentation code in a lookup call at build time
// A key is the literal's text; a template literal's holes become {0}, {1}, ... ("ล้มศัตรู {0}/{1}").
import { parseSync } from 'rolldown/utils';

export const THAI = /[\u0E00-\u0E7F]/;

/** a literal in this place is a name or a type, not text to show */
function skip(n, p, key) {
  if (!p) return false;
  switch (p.type) {
    case 'TSLiteralType': case 'ImportDeclaration': case 'ExportNamedDeclaration': case 'ExportAllDeclaration': case 'ImportExpression': case 'TSEnumMember':
    case 'TSImportType': case 'TSModuleDeclaration': case 'TSExternalModuleReference': case 'ImportAttribute':
      return true;
    case 'Property': case 'PropertyDefinition': case 'MethodDefinition': case 'TSPropertySignature': case 'TSMethodSignature': case 'AccessorProperty':
      return key === 'key' && !p.computed;
    case 'MemberExpression': return key === 'property';
    case 'BinaryExpression': return ['===', '!==', '==', '!='].includes(p.operator); // compared with text from the rules: stays as written
    case 'SwitchCase': return key === 'test';
    case 'TaggedTemplateExpression': return key === 'quasi';
    default: return false;
  }
}

/** literals that hold Thai text and stand where a value is expected: [{ start, end, key, exprs: [{start,end}] }] in source order */
export function scan(code, fileName = 'x.ts') {
  const { program, errors } = parseSync(fileName, code, { lang: 'ts', sourceType: 'module' });
  if (errors?.length && !program?.body?.length) throw new Error(`${fileName}: ${errors[0].message}`);
  const found = [];
  const visit = (n, p, key) => {
    if (!n || typeof n.type !== 'string') return;
    if (n.type.startsWith('TS') && /Type|Interface|Signature/.test(n.type) && n.type !== 'TSAsExpression' && n.type !== 'TSSatisfiesExpression' && n.type !== 'TSTypeAssertion' && n.type !== 'TSNonNullExpression') return; // types hold no text
    if (n.type === 'Literal' && typeof n.value === 'string') { if (THAI.test(n.value) && !skip(n, p, key)) found.push({ start: n.start, end: n.end, key: n.value, exprs: [] }); return; }
    if (n.type === 'TemplateLiteral') {
      const qs = n.quasis.map(q => q.value.cooked ?? q.value.raw);
      if (qs.some(q => THAI.test(q)) && !skip(n, p, key)) found.push({ start: n.start, end: n.end, key: qs.map((q, i) => (i ? `{${i - 1}}` : '') + q).join(''), exprs: n.expressions.map(e => ({ start: e.start, end: e.end })) });
      for (const e of n.expressions) visit(e, n, 'expressions');
      return;
    }
    for (const k in n) {
      if (k === 'type' || k === 'start' || k === 'end' || k === 'typeAnnotation' || k === 'returnType' || k === 'typeParameters' || k === 'typeArguments') continue;
      const v = n[k];
      if (Array.isArray(v)) for (const c of v) visit(c, n, k); else if (v && typeof v === 'object') visit(v, n, k);
    }
  };
  visit(program, null, '');
  found.sort((a, b) => a.start - b.start);
  return found;
}
