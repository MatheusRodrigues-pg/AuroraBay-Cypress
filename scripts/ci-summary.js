const fs = require('fs')
const path = require('path')

const REPORTS_DIR = path.resolve(__dirname, '..', 'reports')
const DEFAULT_RESULTS_PATH = path.join(REPORTS_DIR, 'results.json')
const DEFAULT_SUMMARY_PATH = path.join(REPORTS_DIR, 'summary.md')

const KNOWN_BUGS = [
  {
    id: 'BUG-01',
    rule: 'RN-PAY-08',
    specMatch: 'pagamento-simulado.cy.js',
    titleMatch: 'cartão em 11x',
    scenarioLabel:
      'Pagamento simulado de reserva › Calcular corretamente o valor parcelado com acréscimo de 10% — cartão em 11x',
    description:
      'Deveria registrar R$ 1.100,00 (+10%), mas o backend subtrai R$ 100,00 e persiste R$ 1.000,00.',
  },
  {
    id: 'BUG-02',
    rule: 'RN-DISP-04',
    specMatch: 'detalhes-do-quarto.cy.js',
    titleMatch: 'Suíte Romântica com Hidromassagem',
    scenarioLabel:
      'Consulta de detalhes e disponibilidade do quarto › Aceitar quantidade de hóspedes no limite da capacidade anunciada da Suíte Romântica com Hidromassagem',
    description:
      'Quarto anunciado para 2 hóspedes, mas a validação rejeita 2 ou mais hóspedes e desabilita a reserva.',
  },
]

function formatDuration(ms) {
  const value = Number(ms) || 0
  if (value < 1000) return `${Math.round(value)}ms`
  const totalSeconds = value / 1000
  if (totalSeconds < 60) return `${totalSeconds.toFixed(1)}s`
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = Math.round(totalSeconds % 60)
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`
}

function escapeMd(text) {
  return String(text ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ')
    .trim()
}

function findKnownBug(specRelative, scenarioTitle) {
  const normalizedSpec = String(specRelative || '').replace(/\\/g, '/')
  return (
    KNOWN_BUGS.find(
      (bug) => normalizedSpec.includes(bug.specMatch) && scenarioTitle.includes(bug.titleMatch),
    ) || null
  )
}

function getModuleInfo(specRelative) {
  const normalized = String(specRelative || '').replace(/\\/g, '/')
  if (normalized.includes('/public/')) {
    return { key: 'public', label: 'Público', sectionTitle: '🌐 Área Pública' }
  }
  if (normalized.includes('/admin/')) {
    return { key: 'admin', label: 'Admin', sectionTitle: '🔐 Área Administrativa' }
  }
  return { key: 'other', label: 'Outros', sectionTitle: '📁 Outros' }
}

function normalizeCypressResults(rawResults) {
  const runs = Array.isArray(rawResults.runs) ? rawResults.runs : []

  const normalizedRuns = runs.map((run) => {
    const specRelative = String(run.spec?.relative || run.spec?.name || '').replace(/\\/g, '/')
    const specFile = path.basename(specRelative)
    const moduleInfo = getModuleInfo(specRelative)
    const tests = Array.isArray(run.tests) ? run.tests : []

    const normalizedTests = tests.map((test) => {
      const titleParts = Array.isArray(test.title) ? test.title : [String(test.title || '')]
      const suite = titleParts.length > 1 ? titleParts.slice(0, -1).join(' › ') : specFile
      const name = titleParts[titleParts.length - 1] || '(sem título)'
      const attempts = Array.isArray(test.attempts) ? test.attempts : []
      const duration =
        typeof test.duration === 'number'
          ? test.duration
          : attempts.reduce((acc, a) => acc + (Number(a.wallClockDuration) || 0), 0)
      const knownBug = findKnownBug(specRelative, name)

      return {
        suite,
        name,
        state: test.state || 'unknown',
        duration,
        attempts: attempts.length || 1,
        displayError: test.displayError || null,
        knownBugId: knownBug ? knownBug.id : null,
      }
    })

    const suiteName = normalizedTests[0]?.suite || specFile
    const stats = run.stats || {}
    const total = stats.tests ?? normalizedTests.length
    const passed = stats.passes ?? normalizedTests.filter((t) => t.state === 'passed').length
    const failed = stats.failures ?? normalizedTests.filter((t) => t.state === 'failed').length
    const pending = stats.pending ?? normalizedTests.filter((t) => t.state === 'pending').length
    const skipped = stats.skipped ?? normalizedTests.filter((t) => t.state === 'skipped').length
    const duration =
      stats.duration ?? normalizedTests.reduce((acc, t) => acc + (Number(t.duration) || 0), 0)

    return {
      specRelative,
      specFile,
      moduleKey: moduleInfo.key,
      moduleLabel: moduleInfo.label,
      suiteName,
      stats: { total, passed, failed, pending, skipped, duration },
      tests: normalizedTests,
    }
  })

  const totalTests =
    rawResults.totalTests ?? normalizedRuns.reduce((acc, r) => acc + r.stats.total, 0)
  const totalPassed =
    rawResults.totalPassed ?? normalizedRuns.reduce((acc, r) => acc + r.stats.passed, 0)
  const totalFailed =
    rawResults.totalFailed ?? normalizedRuns.reduce((acc, r) => acc + r.stats.failed, 0)
  const totalPending =
    rawResults.totalPending ?? normalizedRuns.reduce((acc, r) => acc + r.stats.pending, 0)
  const totalSkipped =
    rawResults.totalSkipped ?? normalizedRuns.reduce((acc, r) => acc + r.stats.skipped, 0)
  const totalDuration =
    rawResults.totalDuration ?? normalizedRuns.reduce((acc, r) => acc + r.stats.duration, 0)

  return {
    generatedAt: new Date().toISOString(),
    baseUrl: rawResults.config?.baseUrl || process.env.BASE_URL || '',
    cypressVersion: rawResults.cypressVersion || '',
    browserName: rawResults.browserName || '',
    browserVersion: rawResults.browserVersion || '',
    osName: rawResults.osName || '',
    totals: {
      specs: normalizedRuns.length,
      tests: totalTests,
      passed: totalPassed,
      failed: totalFailed,
      pending: totalPending,
      skipped: totalSkipped,
      duration: totalDuration,
    },
    runs: normalizedRuns,
  }
}

function buildSummaryMarkdown(summaryData) {
  const { totals, runs } = summaryData
  const allTests = runs.flatMap((run) =>
    run.tests.map((test) => ({
      ...test,
      specRelative: run.specRelative,
      specFile: run.specFile,
      moduleLabel: run.moduleLabel,
    })),
  )

  const failedTests = allTests.filter((t) => t.state === 'failed')
  const knownBugFailures = failedTests.filter((t) => Boolean(t.knownBugId))
  const unexpectedFailures = failedTests.filter((t) => !t.knownBugId)
  const passRate = totals.tests > 0 ? ((totals.passed / totals.tests) * 100).toFixed(1) : '0.0'

  const lines = []

  lines.push('# 🧪 Relatório de Regressão Cypress — Aurora Bay Hotel & Spa')
  lines.push('')

  let bannerText
  if (totals.failed === 0) {
    bannerText = `✅ **Todos os ${totals.tests} cenários passaram (${passRate}%)**`
  } else if (unexpectedFailures.length === 0) {
    const bugIds = knownBugFailures.map((t) => t.knownBugId).join(', ')
    bannerText = `⚠️ **${totals.passed}/${totals.tests} cenários aprovados (${passRate}%)** — todas as ${knownBugFailures.length} falhas são defeitos conhecidos (${bugIds}); **0 regressões inesperadas**.`
  } else {
    bannerText = `❌ **${unexpectedFailures.length} falha(s) inesperada(s) detectada(s)** (${totals.passed}/${totals.tests} aprovados · ${passRate}% · ${knownBugFailures.length} defeito(s) conhecido(s)).`
  }
  lines.push(`> ${bannerText}`)
  lines.push('')

  const metaParts = []
  if (summaryData.baseUrl) metaParts.push(`**Ambiente:** \`${summaryData.baseUrl}\``)
  if (summaryData.browserName) {
    metaParts.push(
      `**Navegador:** ${summaryData.browserName} ${summaryData.browserVersion || ''}`.trim(),
    )
  }
  if (summaryData.cypressVersion) metaParts.push(`**Cypress:** ${summaryData.cypressVersion}`)
  metaParts.push(`**Duração total:** ${formatDuration(totals.duration)}`)
  lines.push(metaParts.join(' · '))
  lines.push('')

  // 1. KPI Summary Table
  lines.push('## 📊 Resumo Geral')
  lines.push('')
  lines.push('| Métrica | Valor |')
  lines.push('|---|---:|')
  lines.push(`| 📁 Arquivos de teste (specs) | ${totals.specs} |`)
  lines.push(`| 🧪 Total de cenários | ${totals.tests} |`)
  lines.push(`| ✅ Passaram | ${totals.passed} |`)
  lines.push(
    `| ❌ Falharam | ${totals.failed} (${knownBugFailures.length} conhecidos · ${unexpectedFailures.length} inesperadas) |`,
  )
  lines.push(`| ⏭️ Pendentes / Ignorados | ${totals.pending + totals.skipped} |`)
  lines.push(`| 📈 Taxa de aprovação | ${passRate}% |`)
  lines.push(`| ⏱️ Duração total | ${formatDuration(totals.duration)} |`)
  lines.push('')

  // 2. Known Bugs Tracker
  lines.push('## 🐛 Monitoramento de Defeitos Conhecidos')
  lines.push('')
  lines.push('| Bug | Regra | Cenário | Status nesta execução | Comportamento monitorado |')
  lines.push('|---|---|---|---|---|')
  for (const bug of KNOWN_BUGS) {
    const matched = allTests.find((t) => t.knownBugId === bug.id)
    let bugStatus = '⚪ Não executado'
    if (matched) {
      bugStatus =
        matched.state === 'failed'
          ? '🔴 Reproduzido (falha esperada)'
          : '🟢 Corrigido (cenário passou!)'
    }
    lines.push(
      `| **${bug.id}** | \`${bug.rule}\` | ${escapeMd(bug.scenarioLabel)} | ${bugStatus} | ${escapeMd(bug.description)} |`,
    )
  }
  lines.push('')

  // 3. Failure Details
  if (failedTests.length > 0) {
    lines.push(`## ❌ Detalhes das Falhas (${failedTests.length})`)
    lines.push('')
    for (const test of failedTests) {
      const badge = test.knownBugId
        ? `<code>${test.knownBugId} · falha esperada</code>`
        : '<code>REGRESSÃO</code>'
      lines.push('<details open>')
      lines.push(
        `<summary>${badge} <b>${escapeMd(test.suite)} › ${escapeMd(test.name)}</b> (<code>${test.specFile}</code> · ${formatDuration(test.duration)})</summary>`,
      )
      lines.push('')
      const errorText = String(test.displayError || 'Sem detalhes de erro capturados.')
        .trim()
        .split('\n')
        .slice(0, 20)
        .join('\n')
      lines.push('```text')
      lines.push(errorText)
      lines.push('```')
      lines.push('')
      lines.push('</details>')
      lines.push('')
    }
  }

  // 4. Summary per Spec
  lines.push('## 📁 Resumo por Arquivo (Spec)')
  lines.push('')
  lines.push('| Módulo | Arquivo | Funcionalidade / Suite | Total | ✅ | ❌ | ⏭️ | Duração | Status |')
  lines.push('|---|---|---|---:|---:|---:|---:|---:|---|')
  for (const run of runs) {
    const hasUnexpected = run.tests.some((t) => t.state === 'failed' && !t.knownBugId)
    let statusIcon = '✅ Passou'
    if (hasUnexpected) {
      statusIcon = '❌ Falhou'
    } else if (run.stats.failed > 0) {
      statusIcon = '⚠️ Bug conhecido'
    }

    lines.push(
      `| ${run.moduleLabel} | \`${run.specFile}\` | ${escapeMd(run.suiteName)} | ${run.stats.total} | ${run.stats.passed} | ${run.stats.failed} | ${run.stats.pending + run.stats.skipped} | ${formatDuration(run.stats.duration)} | ${statusIcon} |`,
    )
  }
  lines.push('')

  // 5. All Scenarios Grouped by Module & Spec
  lines.push(`## 📋 Todos os Cenários Executados (${totals.tests})`)
  lines.push('')

  const moduleGroups = [
    { key: 'public', title: '🌐 Área Pública' },
    { key: 'admin', title: '🔐 Área Administrativa' },
    { key: 'other', title: '📁 Outros' },
  ]

  let globalIndex = 0
  for (const group of moduleGroups) {
    const groupRuns = runs.filter((r) => r.moduleKey === group.key)
    if (groupRuns.length === 0) continue

    const groupTotal = groupRuns.reduce((acc, r) => acc + r.stats.total, 0)
    const groupPassed = groupRuns.reduce((acc, r) => acc + r.stats.passed, 0)
    lines.push(`### ${group.title} (${groupPassed}/${groupTotal} aprovados)`)
    lines.push('')

    for (const run of groupRuns) {
      const hasUnexpected = run.tests.some((t) => t.state === 'failed' && !t.knownBugId)
      const icon = hasUnexpected ? '❌' : run.stats.failed > 0 ? '⚠️' : '✅'

      lines.push('<details open>')
      lines.push(
        `<summary>${icon} <b>${escapeMd(run.suiteName)}</b> (<code>${run.specFile}</code>) — ${run.stats.passed}/${run.stats.total} · ${formatDuration(run.stats.duration)}</summary>`,
      )
      lines.push('')
      lines.push('| # | Status | Cenário | Duração | Tentativas | Observação |')
      lines.push('|---:|---|---|---:|---:|---|')

      for (const test of run.tests) {
        globalIndex += 1
        let statusLabel = '⚪ Outro'
        if (test.state === 'passed') statusLabel = '✅ Passou'
        else if (test.state === 'failed') statusLabel = '❌ Falhou'
        else if (test.state === 'pending') statusLabel = '⏭️ Pendente'
        else if (test.state === 'skipped') statusLabel = '⏭️ Ignorado'

        const notes = []
        if (test.knownBugId && test.state === 'failed') {
          notes.push(`${test.knownBugId} (falha esperada)`)
        } else if (test.knownBugId && test.state === 'passed') {
          notes.push(`${test.knownBugId} corrigido!`)
        } else if (test.state === 'failed') {
          notes.push('Regressão inesperada')
        }
        if (test.attempts > 1) {
          notes.push(`Flaky (${test.attempts} tentativas)`)
        }

        lines.push(
          `| ${globalIndex} | ${statusLabel} | ${escapeMd(test.name)} | ${formatDuration(test.duration)} | ${test.attempts} | ${notes.length > 0 ? notes.join('; ') : '—'} |`,
        )
      }

      lines.push('')
      lines.push('</details>')
      lines.push('')
    }
  }

  lines.push('---')
  lines.push(
    '📎 **Artefatos da execução:** `reports/html/index.html` (HTML interativo com screenshots), `reports/junit/*.xml` (JUnit XML), `reports/summary.md`, `reports/results.json` e `cypress/screenshots/`.',
  )
  lines.push('')

  return lines.join('\n')
}

function saveRunSummary(rawResults) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true })
  const normalized = normalizeCypressResults(rawResults)
  fs.writeFileSync(DEFAULT_RESULTS_PATH, JSON.stringify(normalized, null, 2), 'utf8')
  const markdown = buildSummaryMarkdown(normalized)
  fs.writeFileSync(DEFAULT_SUMMARY_PATH, markdown, 'utf8')
  return { normalized, markdown }
}

function main() {
  const args = process.argv.slice(2)
  const printToStdout = args.includes('--stdout')
  const stepSummaryPath = process.env.GITHUB_STEP_SUMMARY

  if (!fs.existsSync(DEFAULT_RESULTS_PATH)) {
    const fallback = [
      '# 🧪 Relatório de Regressão Cypress — Aurora Bay Hotel & Spa',
      '',
      '> ❌ **Arquivo `reports/results.json` não encontrado.** A execução do Cypress pode ter sido interrompida antes de finalizar.',
      '',
    ].join('\n')

    if (stepSummaryPath) {
      fs.appendFileSync(stepSummaryPath, fallback, 'utf8')
    }
    console.warn('Aviso: reports/results.json não encontrado.')
    return
  }

  const data = JSON.parse(fs.readFileSync(DEFAULT_RESULTS_PATH, 'utf8'))
  const markdown = buildSummaryMarkdown(data)
  fs.writeFileSync(DEFAULT_SUMMARY_PATH, markdown, 'utf8')

  if (stepSummaryPath) {
    fs.appendFileSync(stepSummaryPath, markdown, 'utf8')
    console.log(`Resumo publicado em GITHUB_STEP_SUMMARY (${stepSummaryPath}).`)
  } else {
    console.log(`Resumo gerado em ${DEFAULT_SUMMARY_PATH}.`)
  }

  if (printToStdout) {
    console.log('')
    console.log(markdown)
  }
}

if (require.main === module) {
  main()
}

module.exports = {
  normalizeCypressResults,
  buildSummaryMarkdown,
  saveRunSummary,
}
