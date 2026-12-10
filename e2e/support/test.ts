import { test as base, expect, type BrowserContext, type Page } from '@playwright/test'

export { expect }

const CSP_CONSOLE =
  /Content Security Policy|Refused to (load|connect|execute|apply|create|evaluate)/i
const REPORT_BINDING = '__reportCspViolation'

/** En cada documento: reenvía las violaciones de CSP al test (no todas salen por consola). */
const listenForViolations = (binding: string) => {
  document.addEventListener('securitypolicyviolation', (event) => {
    const report = (window as unknown as Record<string, (text: string) => void>)[binding]
    report?.(
      `${event.violatedDirective} bloqueó ${event.blockedURI || '(inline/eval)'} en ${event.sourceFile}:${event.lineNumber}:${event.columnNumber}`,
    )
  })
}

const watchContext = async (context: BrowserContext, problems: string[]) => {
  await context.exposeBinding(REPORT_BINDING, (_source, text: string) => {
    problems.push(`CSP: ${text}`)
  })
  await context.addInitScript(listenForViolations, REPORT_BINDING)
  const watch = (page: Page) => {
    page.on('console', (message) => {
      if (CSP_CONSOLE.test(message.text())) problems.push(`CSP (consola): ${message.text()}`)
    })
    page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`))
  }
  context.pages().forEach(watch)
  context.on('page', watch)
}

/**
 * `test` con guardia: falla si cualquier página del contexto viola la CSP (las cabeceras de
 * `vite preview` son las de Render) o lanza un error no capturado.
 */
export const test = base.extend<{ pageGuard: void }>({
  pageGuard: [
    async ({ context }, use) => {
      const problems: string[] = []
      await watchContext(context, problems)

      await use()

      expect(problems, 'violaciones de CSP o errores de página').toEqual([])
    },
    { auto: true },
  ],
})
