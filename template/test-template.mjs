// Tests the template itself. It makes the mistakes from docs/mistakes.md, one at a time, and checks who notices. It also
// follows the recipes from docs/change-it.md, and there nobody may complain. "npm run setup" deletes this file.
//
//   npm run test:template                all of them
//   npm run test:template -- await       only those with "await" in their name
//   npm run test:template -- --write     writes the table in docs/mistakes.md again
//   npm run test:template -- --part=1/4  only a quarter of them, so GitHub can do four at the same time
import { spawn } from 'node:child_process'
import { cp, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { availableParallelism, tmpdir } from 'node:os'
import { join } from 'node:path'

const COMMANDS = ['lint', 'types', 'test', 'test:package']

const MISTAKES = [
  {
    name: 'You forget an `await`',
    users: 'An error in your package stops their whole server',
    noticed: ['lint'],
    change: (edit) =>
      edit(
        'src/format-bytes.ts',
        (code) =>
          `${code}\nasync function save(): Promise<void> {\n  throw new Error('no space left')\n}\n\nexport function saveLater(): void {\n  save()\n}\n`,
      ),
  },
  {
    name: "You use something that your oldest Node doesn't have",
    users: '`RegExp.escape is not a function`',
    noticed: ['types', 'test:package'],
    change: (edit) =>
      edit(
        'src/format-bytes.ts',
        (code) => `${code}\nexport function escape(text: string): string {\n  return RegExp.escape(text)\n}\n`,
      ),
  },
  {
    name: 'You use `process`, and somebody uses your package in a browser',
    users: '`process is not defined`',
    noticed: ['types', 'test:package'],
    change: (edit) =>
      edit('src/format-bytes.ts', (code) => `${code}\nexport const debug: boolean = Boolean(process.env.DEBUG)\n`),
  },
  {
    name: 'A result is wrong',
    users: 'Minus 1536 bytes are "-1,536 byte" and not "-1.5 kB"',
    noticed: ['test'],
    change: (edit) => edit('src/format-bytes.ts', (code) => code.replace('Math.abs(size)', 'size')),
  },
  {
    name: 'You import a package that only your tools installed',
    users: "`Cannot find package 'nanoid'`",
    noticed: ['test:package'],
    change: (edit) =>
      edit(
        'src/format-bytes.ts',
        (code) => `import { nanoid } from 'nanoid'\n\nexport const id: string = nanoid()\n${code}`,
      ),
  },
  {
    name: 'Your types come from a package in `devDependencies`',
    users: 'Those types are `any`',
    noticed: ['test:package'],
    change: async (edit) => {
      await edit(
        'src/format-bytes.ts',
        (code) => `import type { Plugin } from 'rolldown'\n\nexport type FormatPlugin = Plugin\n${code}`,
      )
      await edit('src/index.ts', (code) => `${code}export type { FormatPlugin } from './format-bytes.ts'\n`)
    },
  },
  {
    name: '`files` is missing in package.json',
    users: 'They get your tests, but not your code',
    noticed: ['test:package'],
    change: (edit) =>
      edit.json('package.json', (pkg) => {
        delete pkg.files
      }),
  },
  {
    name: "`exports` points to a file that isn't there",
    users: '`Cannot find module`',
    noticed: ['test:package'],
    change: (edit) =>
      edit.json('package.json', (pkg) => {
        pkg.exports = './dist/main.js'
      }),
  },
  {
    name: "The README shows an import path that isn't in `exports`",
    users: "`Package subpath './units' is not defined`",
    noticed: ['test:package'],
    change: async (edit) => {
      await edit.json('package.json', (pkg) => {
        pkg.exports = { '.': './dist/index.js' }
      })
      await edit('src/units.ts', () => `export const units: string[] = ['kB', 'MB']\n`)
      await edit(
        'README.md',
        (text) =>
          `${text}\n\`\`\`ts\nimport { units } from 'ts-package-template/units'\n\nunits.length // => 2\n\`\`\`\n`,
      )
    },
  },
  {
    name: 'There is an `await` outside of a function',
    users: "`require()` can't load your package",
    noticed: ['test:package'],
    change: (edit) => edit('src/format-bytes.ts', (code) => `await Promise.resolve()\n\n${code}`),
  },
  {
    name: 'The build writes no types',
    users: 'Everything is `any`',
    noticed: ['test:package'],
    change: (edit) =>
      edit.json('tsconfig.build.json', (config) => {
        config.compilerOptions.declaration = false
      }),
  },
  {
    name: 'Your types need a newer TypeScript than your users have',
    users: "`Cannot find namespace 'Temporal'`",
    noticed: ['test:package'],
    change: async (edit) => {
      await edit.json('tsconfig.json', (config) => {
        config.compilerOptions.lib = ['esnext']
      })
      await edit('src/index.ts', (code) => `${code}export type When = Temporal.Instant\n`)
    },
  },
  {
    name: 'You import `./format-bytes` without `.ts`, in "bundler" mode',
    users: '`Cannot find module` in Node',
    noticed: ['test:package'],
    change: async (edit) => {
      await edit.json('tsconfig.json', (config) => {
        Object.assign(config.compilerOptions, { module: 'esnext', moduleResolution: 'bundler' })
      })
      await edit('src/index.ts', (code) => code.replaceAll('./format-bytes.ts', './format-bytes'))
    },
  },
  {
    name: 'You rename an option, and the README shows the old name',
    users: "They copy an example that doesn't work",
    noticed: ['test:package'],
    change: async (edit) => {
      await edit('src/format-bytes.ts', (code) => code.replaceAll('locale', 'language'))
      await edit('test/format-bytes.test.ts', (code) => code.replaceAll('locale', 'language'))
    },
  },
  {
    name: 'You change a result, and the README shows the old one',
    users: 'They get something else than you promise',
    noticed: ['test:package'],
    change: async (edit) => {
      await edit('src/format-bytes.ts', (code) => code.replace('digits = 1', 'digits = 2'))
      await edit(
        'test/format-bytes.test.ts',
        () =>
          `import { expect, test } from 'vitest'\nimport { formatBytes } from '../src/index.ts'\n\ntest('two digits', () => {\n  expect(formatBytes(1536, { locale: 'en' })).toBe('1.54 kB')\n})\n`,
      )
    },
  },
]

const RECIPES = [
  {
    name: 'Nothing changes',
    change: async () => {},
  },
  {
    name: 'A second import path',
    change: async (edit) => {
      await edit.json('package.json', (pkg) => {
        pkg.exports = { '.': './dist/index.js', './units': './dist/units.js' }
      })
      await edit('src/units.ts', () => `export const units: string[] = ['kB', 'MB']\n`)
      await edit(
        'README.md',
        (text) =>
          `${text}\n\`\`\`ts\nimport { units } from 'ts-package-template/units'\n\nunits.length // => 2\n\`\`\`\n`,
      )
    },
  },
  {
    name: 'A command, with the types of Node',
    install: ['@types/node'],
    change: async (edit) => {
      await edit.json('tsconfig.json', (config) => {
        config.compilerOptions.types = ['node']
      })
      await edit.json('package.json', (pkg) => {
        pkg.bin = './dist/cli.js'
      })
      await edit(
        'src/cli.ts',
        () =>
          `#!/usr/bin/env node\nimport { formatBytes } from './index.ts'\n\nconsole.log(formatBytes(Number(process.argv[2])))\n`,
      )
    },
  },
  {
    name: 'Something that only browsers have',
    change: async (edit) => {
      await edit.json('tsconfig.json', (config) => {
        config.compilerOptions.lib = ['es2023', 'dom']
      })
      await edit(
        'src/index.ts',
        (code) => `${code}\nexport function show(text: string): void {\n  document.title = text\n}\n`,
      )
    },
  },
]

const words = process.argv.slice(2)
const write = words.includes('--write')
const [part, parts] = (words.find((word) => word.startsWith('--part='))?.slice(7) ?? '1/1').split('/').map(Number)
const only = words.find((word) => !word.startsWith('--'))?.toLowerCase() ?? ''
const list = [...RECIPES.map((recipe) => ({ ...recipe, noticed: [] })), ...MISTAKES]
  .filter(({ name }) => name.toLowerCase().includes(only))
  .filter((_, i) => i % parts === part - 1)
const queue = list.values()
let surprises = 0
await Promise.all(
  Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 3)) }, async () => {
    for (const mistake of queue) {
      const { noticed, says } = await tryIt(mistake)
      const expected = noticed.join() === mistake.noticed.join()
      if (!expected) surprises += 1
      console.log(
        `${expected ? ' ' : '!'} ${mistake.name}\n    ${noticed.join(', ') || 'nobody'}${expected ? '' : `, and I expected ${mistake.noticed.join(', ') || 'nobody'}`}`,
      )
      for (const line of says) console.log(`      ${line}`)
    }
  }),
)

const table = [
  '| The mistake | What your users get | Who notices |',
  '|---|---|---|',
  ...MISTAKES.map(({ name, users, noticed }) => `| ${name} | ${users} | \`${noticed[0]}\` |`),
].join('\n')
const page = await readFile('docs/mistakes.md', 'utf8')
const right = page.replace(/<!-- table -->[\s\S]*<!-- end -->/, () => `<!-- table -->\n${table}\n<!-- end -->`)
if (write) await writeFile('docs/mistakes.md', right)
else if (right !== page) {
  console.log('\nThe table in docs/mistakes.md is old. Run "npm run test:template -- --write".')
  surprises += 1
}
process.exitCode = surprises ? 1 : 0

/** Makes a copy of the template, changes it, and runs all the commands there. */
async function tryIt({ change, install }) {
  const folder = await mkdtemp(join(tmpdir(), 'template-'))
  try {
    await cp('.', folder, { recursive: true, filter: (path) => !/^(node_modules|dist|\.git)([\\/]|$)/.test(path) })
    if (install) await npm(folder, 'install', '-D', ...install)
    else await symlink(join(process.cwd(), 'node_modules'), join(folder, 'node_modules'), 'junction')
    const edit = async (file, how) => {
      const before = await readFile(join(folder, file), 'utf8').catch(() => '')
      const after = how(before)
      if (after === before) throw new Error(`The change to ${file} does nothing.`)
      await writeFile(join(folder, file), after)
    }
    edit.json = (file, how) =>
      edit(file, (text) => {
        const data = JSON.parse(text)
        how(data)
        return JSON.stringify(data, null, 2)
      })
    await change(edit)
    const runs = await Promise.all(COMMANDS.map((command) => npm(folder, 'run', '--silent', command)))
    const says = runs.flatMap(({ code, text }, i) =>
      code
        ? [
            `${COMMANDS[i]}: ${text
              .split('\n')
              .find((line) => /✗|rror|×|warning/.test(line))
              ?.trim()}`,
          ]
        : [],
    )
    return { noticed: COMMANDS.filter((_, i) => runs[i].code !== 0), says }
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}

function npm(cwd, ...args) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [process.env.npm_execpath, ...args], {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let text = ''
    for (const out of [child.stdout, child.stderr])
      out.on('data', (data) => {
        text += data
      })
    child.on('close', (code) => resolve({ code, text }))
  })
}
