const fs = require('fs')
const path = require('path')

const e2eDir = path.resolve(__dirname, '..', 'cypress', 'e2e')

function collectSpecs(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...collectSpecs(fullPath))
    } else if (entry.isFile() && entry.name.endsWith('.cy.js')) {
      files.push(fullPath)
    }
  }
  return files.sort()
}

const specs = collectSpecs(e2eDir)
let totalTests = 0

console.log('Listando cenários descobertos (Cypress):')
console.log('')

for (const spec of specs) {
  const relPath = path.relative(path.resolve(__dirname, '..'), spec).replace(/\\/g, '/')
  const content = fs.readFileSync(spec, 'utf8')

  const describeMatch = content.match(/describe\(\s*['"`]([^'"`]+)['"`]/)
  const suiteName = describeMatch ? describeMatch[1] : relPath

  const testRegex = /\bit\(\s*['"`]([^'"`]+)['"`]/g
  let match
  while ((match = testRegex.exec(content)) !== null) {
    totalTests += 1
    console.log(`  [${relPath}] ${suiteName} › ${match[1]}`)
  }
}

console.log('')
console.log(`Total: ${totalTests} cenários em ${specs.length} arquivos.`)
