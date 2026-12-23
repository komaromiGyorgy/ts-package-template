// Makes this template your package: asks four questions, writes the answers everywhere, and deletes what only the
// template needs, also this file.
//
//   npm run setup              asks you
//   npm run setup -- --help    shows how to give the answers right away
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile, rm, writeFile } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import { parseArgs, promisify } from 'node:util'

const ONLY_FOR_THE_TEMPLATE = ['template', 'docs', '.github/workflows/template.yml']
const HELP = `"npm run setup" asks you four questions. You can also give all the answers right away:

  npm run setup -- --name my-package --description "What it does" --author "Your Name" --repository you/my-package`

const text = { type: 'string' }
const { values: given } = parseArgs({
  options: { name: text, description: text, author: text, repository: text, help: { type: 'boolean' } },
})
if (given.help) {
  console.log(HELP)
  process.exit()
}
const pkg = JSON.parse(await readFile('package.json', 'utf8'))
const template = pkg.name
if (!/^(ts|vue)-package-template$/.test(template)) {
  console.error(`This is done already: package.json says "${pkg.name}".`)
  process.exit(1)
}

const origin = await ask('git', 'remote', 'get-url', 'origin')
const [, repositoryHere = ''] = /github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?$/.exec(origin) ?? []
let terminal
let lines
const answers = {
  name: await question('name', 'Name of the package', repositoryHere.split('/')[1]?.toLowerCase(), checkName),
  description: await question('description', 'What it does, in one sentence'),
  author: await question('author', 'Your name', await ask('git', 'config', 'user.name')),
  repository: await question('repository', 'Repository on GitHub', repositoryHere, async (answer) =>
    /^[\w.-]+\/[\w.-]+$/.test(answer) ? '' : 'Write it as owner/name.',
  ),
  year: String(new Date().getFullYear()),
}
terminal?.close()

const github = `https://github.com/${answers.repository}`
Object.assign(pkg, {
  name: answers.name,
  version: '0.1.0',
  description: answers.description,
  author: answers.author,
  homepage: `${github}#readme`,
  bugs: `${github}/issues`,
  repository: { type: 'git', url: `git+${github}.git` },
})
delete pkg.private
delete pkg.scripts.setup
delete pkg.scripts['test:template']
await save('package.json', pkg)
const lock = JSON.parse(await readFile('package-lock.json', 'utf8'))
Object.assign(lock, { name: answers.name, version: '0.1.0' })
Object.assign(lock.packages[''], { name: answers.name, version: '0.1.0' })
await save('package-lock.json', lock)
await writeFile('README.md', fill(await readFile('template/README.md', 'utf8')))
await writeFile('CONTRIBUTING.md', fill(await readFile('template/CONTRIBUTING.md', 'utf8')))
await writeFile(
  'LICENSE',
  (await readFile('LICENSE', 'utf8')).replace(/^Copyright .*$/m, fill('Copyright (c) {{year}} {{author}}')),
)
await Promise.all(ONLY_FOR_THE_TEMPLATE.map((path) => rm(path, { recursive: true, force: true })))

const example = ['src', 'test', 'playground', 'README.md'].filter((path) => existsSync(path))
console.log(`
This is ${answers.name} now. What comes next:

  1. Put your own code where the example is: ${example.join(', ')}
  2. npm run dev      keep this open while you write
  3. npm run check    everything that has to be right before you publish

How to publish it: https://github.com/komaromiGyorgy/${template}/blob/main/docs/publish.md
All the commands are in CONTRIBUTING.md.`)

/** Takes the answer from the command line, or asks until it's a good one. */
async function question(key, label, suggestion = '', problemWith = async () => '') {
  for (let answer = given[key]; ; answer = undefined) {
    answer ??= (await nextLine(`${label}${suggestion ? ` (${suggestion})` : ''}: `)) || suggestion
    const problem = answer ? await problemWith(answer) : 'I need an answer here.'
    if (!problem) return answer
    console.log(`  ${problem}`)
    if (given[key] !== undefined) process.exit(1)
  }
}

/** Waits for one line, from you or from another program. */
async function nextLine(prompt) {
  terminal ??= createInterface({ input: process.stdin, output: process.stdout })
  lines ??= terminal[Symbol.asyncIterator]()
  terminal.setPrompt(prompt)
  try {
    terminal.prompt()
  } catch {
    // The other program is done already, but its last lines may still wait here.
  }
  const { value, done } = await lines.next()
  if (done) {
    console.error(`\n\nI got no answer, so nothing is changed.\n\n${HELP}`)
    process.exit(1)
  }
  return value.trim()
}

async function checkName(name) {
  if (!/^(@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*$/.test(name))
    return 'npm only allows small letters, digits, ".", "_" and "-".'
  const taken = await ask(process.execPath, process.env.npm_execpath, 'view', name, 'version')
  return taken
    ? `${name} exists on npm already, in version ${taken}. With your user name in front it's free: @your-npm-name/${name.split('/').at(-1)}`
    : ''
}

/** Asks another program, and takes silence for "no". */
async function ask(program, ...args) {
  return promisify(execFile)(program, args).then(
    ({ stdout }) => stdout.trim(),
    () => '',
  )
}

function fill(words) {
  return words.replace(/\{\{(\w+)\}\}/g, (_match, key) => answers[key])
}

function save(file, data) {
  return writeFile(file, `${JSON.stringify(data, null, 2)}\n`)
}
