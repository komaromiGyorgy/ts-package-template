// Your other tests run on the source. This one runs on what your users get: it packs the package, installs it in an
// empty project, and uses it there. The examples from your README run too.
//
//   npm run test:package              the whole check
//   npm run test:package -- --keep    leaves the empty project there, so you can look around in it
import { execFile } from 'node:child_process'
import { mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, sep } from 'node:path'
import { styleText } from 'node:util'

/** The oldest TypeScript that your users may have. The newest one is the one in your devDependencies. */
const OLDEST_TYPESCRIPT = '5.9'

/** What an error means for a package. The first one that fits is printed under the error. */
const HINTS = [
  [
    /Cannot find package/,
    'Your code needs it, so it belongs in "dependencies".\nYour own tests find it anyway, because it is installed here.',
  ],
  [
    /ERR_REQUIRE_ASYNC_MODULE/,
    'There is an "await" outside of a function. With it, nobody can load your package with require().',
  ],
  [/ERR_PACKAGE_PATH_NOT_EXPORTED/, '"exports" in package.json has to name every path that people import.'],
  [/ERR_MODULE_NOT_FOUND/, 'That file is not in the package. Look at "files" and "exports" in package.json.'],
  [/TS7016/, 'The package has no types for this, so it is "any" for your users.'],
  [
    /^README\.md, line \d+: error TS(1\d{3}|2304)\b/m,
    'What comes after "// =>" in the README is code too, so a string needs quotes.',
  ],
  [
    /^node_modules.*TS2307/m,
    'Your types need a package that your users do not have. It belongs in "dependencies" too.',
  ],
]

const pkg = JSON.parse(await readFile('package.json', 'utf8'))
const project = await realpath(await mkdtemp(join(tmpdir(), 'stranger-')))
const paths = importPaths(pkg.exports)
let failed = false

try {
  if (await step('pack', packAndInstall)) {
    await step('files', listFiles)
    // If nobody can import it, the other two would only say the same again.
    const loads = await step('import', () => namesOf('import'))
    if (loads) await step('require', () => namesOf('require'))
    const examples = await saveExamples()
    await step('types', checkTypes)
    if (loads) await step('README', () => runExamples(examples))
  }
  console.log(failed ? '\nDo not publish this yet.' : '\nThis works for somebody who only has your package.')
} finally {
  if (process.argv.includes('--keep')) console.log(`The empty project is still there: ${project}`)
  else await rm(project, { recursive: true, force: true })
}
process.exitCode = failed ? 1 : 0

/** Builds the package like "npm publish" does, and installs it in the empty project. */
async function packAndInstall() {
  await npm(process.cwd(), 'pack', '--pack-destination', project)
  const [tarball] = await readdir(project)
  await save('package.json', JSON.stringify({ private: true, type: 'module' }))
  await npm(project, 'install', `./${tarball}`, `typescript@${OLDEST_TYPESCRIPT}`)
  return `${tarball}, installed in an empty project`
}

/** Only what belongs in a package, and nothing that is just for you. */
async function listFiles() {
  const root = join(project, 'node_modules', pkg.name)
  const files = (await readdir(root, { recursive: true, withFileTypes: true }))
    .filter((file) => file.isFile())
    .map((file) =>
      join(file.parentPath, file.name)
        .slice(root.length + 1)
        .replaceAll('\\', '/'),
    )
    .filter((file) => !file.startsWith('node_modules/'))
  const extra = files.filter(
    (file) =>
      !/^(dist\/|package\.json$|(readme|licen[cs]e|changelog)(\.\w+)?$)/i.test(file) || /\.(test|spec)\./.test(file),
  )
  if (extra.length)
    throw new Error(
      `These are not for your users: ${extra.join(', ')}\n"files" in package.json says what goes into the package.`,
    )
  return `${files.length} files, and all of them belong there`
}

/** Loads every path in Node, and lists what it exports. */
async function namesOf(how) {
  const load = (path) => (how === 'import' ? `await import('${path}')` : `require('${path}')`)
  const code = paths.map((path) => `console.log('${path}:', Object.keys(${load(path)}).join(', '))`).join('\n')
  return (await node(`--input-type=${how === 'import' ? 'module' : 'commonjs'}`, '-e', code))
    .trim()
    .split('\n')
    .join('; ')
}

/** Checks the types of every path and every example, with both TypeScripts, the way Node and the way bundlers do it. */
async function checkTypes() {
  await save('all.ts', paths.map((path, i) => `export * as all${i} from '${path}'\n`).join(''))
  const folders = [join(project, 'node_modules/typescript'), join(process.cwd(), 'node_modules/typescript')]
  const versions = await Promise.all(
    folders.map(async (folder) => JSON.parse(await readFile(join(folder, 'package.json'), 'utf8')).version),
  )
  const runs = await Promise.allSettled(
    folders.flatMap((folder, i) =>
      ['nodenext', 'bundler'].map(async (mode) => {
        const compilerOptions = {
          strict: true,
          skipLibCheck: false,
          types: [],
          target: 'es2023',
          module: mode === 'bundler' ? 'esnext' : mode,
          moduleResolution: mode,
          rootDir: '.',
          outDir: `out-${mode}-${i}`,
        }
        await save(`tsconfig.${mode}-${i}.json`, JSON.stringify({ compilerOptions, include: ['*.ts'] }))
        await node(join(folder, 'bin/tsc'), '-p', `tsconfig.${mode}-${i}.json`).catch((error) => {
          throw new Error(`${error.message}\nThat was TypeScript ${versions[i]} with "moduleResolution": "${mode}".`)
        })
      }),
    ),
  )
  const broken = runs.find(({ status }) => status === 'rejected')
  if (broken) throw broken.reason
  return `right in TypeScript ${versions.join(' and ')}, for Node and for bundlers like Vite`
}

/** Takes the examples out of the README. A block counts as an example if it imports this package. */
async function saveExamples() {
  const readme = await readFile('README.md', 'utf8')
  const examples = [...readme.matchAll(/^```(?:ts|js)\r?\n(.*?)^```/gms)].filter(([, code]) =>
    new RegExp(`from ['"]${pkg.name}\\b`).test(code),
  )
  await save(
    'check.mjs',
    `import { inspect, isDeepStrictEqual } from 'node:util'
globalThis.check = (line, is, promised) => {
  if (!isDeepStrictEqual(is, promised)) throw new Error(\`README.md, line \${line} promises \${inspect(promised)}, but you get \${inspect(is)}\`)
}`,
  )
  return Promise.all(
    examples.map(async (example, i) => {
      const before = readme.slice(0, example.index).split('\n').length
      const code = example[1]
        .split(/\r?\n/)
        .map((text, n) => promise(text, before + n + 1))
        .join('\n')
      // As many empty lines as in the README, so TypeScript names the right line.
      await save(
        `readme-${i + 1}.ts`,
        `declare const check: (line: number, is: unknown, promised: unknown) => void${'\n'.repeat(before)}${code}`,
      )
      return `readme-${i + 1}.js`
    }),
  )
}

/** Turns "sum(1, 2) // => 3" into a check that it really is 3. */
function promise(text, line) {
  const [, space, name, value, result] = /^(\s*)(?:const (\w+) = )?(.+?);?\s*\/\/ => (.+)$/.exec(text) ?? []
  if (!result) return text
  if (/^[)\]}]/.test(value))
    throw new Error(`README.md, line ${line}: put the whole call on one line with its "// =>".`)
  return name
    ? `${space}const ${name} = ${value}; check(${line}, ${name}, ${result})`
    : `${space}check(${line}, ${value}, ${result})`
}

async function runExamples(examples) {
  if (!examples.length)
    throw new Error(`No example imports ${pkg.name}. Show people how to use it, in a block that starts with \`\`\`ts.`)
  await Promise.all(examples.map((file) => node('--import', './check.mjs', `out-nodenext-1/${file}`)))
  return `${examples.length === 1 ? 'the example runs, with the result it promises' : `all ${examples.length} examples run, with the results they promise`}`
}

/** Everything people can import, without package.json and CSS files. */
function importPaths(exports) {
  const all = typeof exports === 'object' ? Object.keys(exports).filter((key) => key.startsWith('.')) : []
  return (all.length ? all : ['.'])
    .filter((path) => !/\.(json|css)$|\*/.test(path))
    .map((path) => path.replace('.', pkg.name))
}

async function step(name, work) {
  try {
    console.log(`${styleText('green', '✓')} ${name.padEnd(8)} ${await work()}`)
    return true
  } catch (error) {
    failed = true
    const hint = HINTS.find(([sign]) => sign.test(error.message))?.[1]
    const text = [error.message.replace(/^Error \[\w+\]: /gm, ''), ...(hint ? [hint] : [])].join('\n')
    console.log(`${styleText('red', '✗')} ${name.padEnd(8)} ${text.replaceAll('\n', '\n           ')}`)
  }
}

function save(file, text) {
  return writeFile(join(project, file), text)
}

function npm(cwd, ...args) {
  const cli = process.env.npm_execpath
  if (!cli?.endsWith('npm-cli.js')) throw new Error('Start this with "npm run test:package".')
  // "npm publish --dry-run" hands its --dry-run down to every npm that it starts, also to this one.
  const always = ['--dry-run=false', '--ignore-scripts=false', '--no-audit', '--no-fund', '--loglevel=error']
  return run(cwd, [cli, ...args, ...always])
}

function node(...args) {
  return run(project, args)
}

/** Runs Node and gives back what it printed. If it fails, the error has only the lines that matter. */
function run(cwd, args) {
  return new Promise((resolve, reject) => {
    execFile(process.execPath, args, { cwd }, (error, stdout, stderr) => {
      if (!error) return resolve(stdout)
      const lines = `${stdout}\n${stderr}`
        .replaceAll(`${project}${sep}`, '')
        .replace(/readme-\d+\.ts\((\d+),\d+\)/g, 'README.md, line $1')
        .split(/\r?\n/)
        .filter((line) => line.trim() && !line.startsWith('> '))
      const errors = lines.filter((line) => /error TS\d+|^\w*Error\b/.test(line))
      const others = lines.filter((line) => !line.startsWith('npm '))
      reject(new Error((errors.length ? errors.slice(0, 5) : (others.length ? others : lines).slice(-5)).join('\n')))
    })
  })
}
