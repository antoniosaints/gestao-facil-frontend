import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'vue/compiler-sfc'
import ts from 'typescript'

const root = fileURLToPath(new URL('../', import.meta.url))
const controls = new Set(['Button', 'button', 'a', 'RouterLink', 'Switch', 'ModalAction', 'component'])
const isTitle = (prop) =>
  (prop.type === 6 && prop.name === 'title') ||
  (prop.type === 7 && prop.name === 'bind' && prop.arg?.content === 'title')

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(path.join(dir, entry.name)) : [path.join(dir, entry.name)],
  )
}

const violations = []
for (const file of files(path.join(root, 'src'))) {
  if (!/\.(vue|tsx?)$/.test(file) || file.endsWith('.spec.ts')) continue
  const source = fs.readFileSync(file, 'utf8')
  const report = (line) => violations.push(`${path.relative(root, file)}:${line}`)
  if (file.endsWith('.vue')) {
    const { descriptor, errors } = parse(source)
    if (errors.length) throw new Error(`SFC inválido: ${file}`)
    const icons = new Set(['i', 'svg', 'component', 'EntityLink'])
    for (const imported of source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]lucide-vue-next['"]/g)) {
      imported[1].split(',').forEach((name) => icons.add(name.trim().split(/\s+as\s+/).at(-1)))
    }
    const hasIcon = (node) => icons.has(node.tag) || (node.children || []).some(hasIcon)
    function visit(node) {
      if (node.tag === 'AppTooltip' && node.children?.some((child) => child.tag?.endsWith('Trigger'))) {
        violations.push(`${path.relative(root, file)}:${node.loc.start.line} — Trigger deve envolver AppTooltip`)
      }
      if (node.type === 1 && node.props.some(isTitle) && (
        controls.has(node.tag) || icons.has(node.tag) ||
        (/^[a-z]/.test(node.tag) && hasIcon(node))
      )) report(node.loc.start.line)
      for (const child of node.children || []) visit(child)
    }
    if (descriptor.template?.ast) visit(descriptor.template.ast)
  } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
    const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
    function visit(node) {
      if (ts.isCallExpression(node) && ['h', 'render'].includes(node.expression.getText(ast))) {
        const [tag, props] = node.arguments
        const name = tag && (ts.isStringLiteral(tag) ? tag.text : tag.getText(ast))
        if (controls.has(name) && props && ts.isObjectLiteralExpression(props) &&
            props.properties.some((prop) => ts.isPropertyAssignment(prop) &&
              (ts.isStringLiteral(prop.name) ? prop.name.text : prop.name.getText(ast)) === 'title')) {
          report(ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1)
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(ast)
  }
}

if (violations.length) {
  console.error('Use AppTooltip em controles/ícones; title de modais e textos truncados não entra nesta auditoria.\n' + violations.join('\n'))
  process.exitCode = 1
} else {
  console.log('OK: nenhum title nativo em controles ou ícones auditados.')
}
