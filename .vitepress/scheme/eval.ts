import BiwaScheme from 'biwascheme'

export type SchemeRunResult = {
  lines: string[]
  error?: string
}

type CapturePort = { put_string: (s: string) => void; close: () => void }

const capturePort = (sink: string[]): CapturePort => ({
  put_string(s: string) {
    sink.push(s)
  },
  close() {},
})

const snapshotTopEnv = (): Set<string> => new Set(Object.keys(BiwaScheme.TopEnv))

let pristineTopEnv: Set<string> | null = null

const ensureCs61aAliases = () => {
  if (!('nil' in BiwaScheme.TopEnv)) BiwaScheme.TopEnv.nil = BiwaScheme.nil
  if (!('true' in BiwaScheme.TopEnv)) BiwaScheme.TopEnv.true = true
  if (!('false' in BiwaScheme.TopEnv)) BiwaScheme.TopEnv.false = false
}

const getPristineTopEnv = (): Set<string> => {
  if (!pristineTopEnv) {
    ensureCs61aAliases()
    pristineTopEnv = snapshotTopEnv()
  }
  return pristineTopEnv
}

const resetTopEnv = (baseline: Set<string>) => {
  for (const key of Object.keys(BiwaScheme.TopEnv)) {
    if (!baseline.has(key)) delete BiwaScheme.TopEnv[key]
  }
}

const evaluateForms = (
  interpreter: InstanceType<typeof BiwaScheme.Interpreter>,
  code: string,
  takeRuntimeError: () => string | undefined,
): SchemeRunResult => {
  const displayed: string[] = []
  const results: string[] = []
  let error: string | undefined

  const prevOut = BiwaScheme.Port.current_output
  const prevErr = BiwaScheme.Port.current_error
  const port = capturePort(displayed)
  BiwaScheme.Port.current_output = port
  BiwaScheme.Port.current_error = port

  try {
    if (!interpreter.compiler) {
      interpreter.evaluate('()', () => {})
    }
    takeRuntimeError()

    const parser = new BiwaScheme.Parser(code)
    for (;;) {
      const expr = parser.getObject()
      if (expr === BiwaScheme.Parser.EOS) break
      try {
        const expanded = BiwaScheme.Compiler.expand(expr)
        const vm = interpreter.compiler.run(expanded)
        const ret = interpreter.evaluate_vmcode(vm)
        const runtimeErr = takeRuntimeError()
        if (runtimeErr) {
          error = runtimeErr
          break
        }
        if (ret !== BiwaScheme.undef) {
          results.push(BiwaScheme.to_write(ret))
        }
      } catch (e) {
        error = e instanceof Error ? e.message : String(e)
        break
      }
    }
  } catch (e) {
    error = e instanceof Error ? e.message : String(e)
  } finally {
    takeRuntimeError()
    BiwaScheme.Port.current_output = prevOut
    BiwaScheme.Port.current_error = prevErr
  }

  const lines: string[] = []
  const displayText = displayed.join('').replace(/\n$/, '')
  if (displayText) lines.push(displayText)
  lines.push(...results)

  return error ? { lines, error } : { lines }
}

export type SchemeSession = {
  baseline: Set<string>
  interpreter: InstanceType<typeof BiwaScheme.Interpreter>
  run: (code: string) => SchemeRunResult
  reset: () => void
}

export const createSchemeSession = (): SchemeSession => {
  const baseline = getPristineTopEnv()
  resetTopEnv(baseline)
  let pendingRuntimeError: string | undefined
  const interpreter = new BiwaScheme.Interpreter((err: unknown) => {
    pendingRuntimeError = err instanceof Error ? err.message : String(err)
  })

  const takeRuntimeError = () => {
    const err = pendingRuntimeError
    pendingRuntimeError = undefined
    return err
  }

  const reset = () => {
    resetTopEnv(baseline)
    pendingRuntimeError = undefined
    interpreter.call_stack = []
  }

  return {
    baseline,
    interpreter,
    reset,
    run: (code: string) => evaluateForms(interpreter, code, takeRuntimeError),
  }
}

export const formatSchemeOutput = (result: SchemeRunResult): string => {
  if (result.error) return result.error
  return result.lines.join('\n')
}
