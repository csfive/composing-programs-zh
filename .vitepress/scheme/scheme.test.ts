import { describe, expect, it } from 'bun:test'
import { createSchemeSession, formatSchemeOutput } from './eval'
import { extractExecutableSource } from './parse'
import { SchemeSessionRegistry } from './session'

describe('scheme runtime and session', () => {
  it('evaluates expressions, captures display output, and reports errors without throwing', () => {
    const session = createSchemeSession()
    expect(session.run('(display "hi")\n(+ 1 2)')).toEqual({ lines: ['hi', '3'] })

    const err = session.run('(+ 1 2)\n(define)\n(* 2 2)')
    expect(err.error).toBeTruthy()
    expect(err.lines).toEqual(['3'])
    const runtimeErr = session.run('(unknown-fn 1 2)')
    expect(runtimeErr.error).toBeTruthy()
    expect(runtimeErr.lines).toEqual([])
    expect(formatSchemeOutput({ lines: ['a'], error: 'boom' })).toBe('boom')
  })

  it('provides CS61A aliases (nil, true, false) and isolates bindings across reset/sessions', () => {
    const session = createSchemeSession()
    expect(session.run('(cons 1 (cons 2 nil))').lines).toEqual(['(1 2)'])
    expect(session.run('(and true (not false))').lines).toEqual(['#t'])

    session.run('(define answer 42)')
    expect(session.run('answer').lines).toEqual(['42'])
    session.reset()
    expect(session.run('answer').error).toBeTruthy()
    expect(session.run('nil').lines).toEqual(['()'])
  })

  it('extracts executable lines from REPL-prompted code', () => {
    expect(extractExecutableSource('(+ 1 2)\n> (* 3 4)\n5\n> (car (list 9))')).toBe(
      '(* 3 4)\n(car (list 9))',
    )
    expect(extractExecutableSource('(define x 1)')).toBe('(define x 1)')
  })

  it('replays page blocks in index order and shares definitions on the same page', async () => {
    const registry = new SchemeSessionRegistry()
    const outputs: string[] = []
    const makeBlock = (index: number, code: string) => ({
      index,
      getSource: () => code,
      setOutput: (text: string) => {
        if (index === 1) outputs.push(text)
      },
      setRunning: () => {},
    })

    registry.register('/p', makeBlock(1, 'shared'))
    registry.register('/p', makeBlock(0, '(define shared 7)'))
    await registry.bootstrap('/p')
    expect(outputs).toEqual(['7'])
  })
})
