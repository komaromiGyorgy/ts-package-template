# ts-package-template

A starting point for your own npm package in TypeScript. It has the build, the tests and the release, and a guide for each step.

**It also tests your README.** Before you publish, `npm run test:package` packs your package, installs it in an empty project, and runs the examples from your README there.

For example, your code imports `nanoid`, but you forgot to put it in `dependencies`. Then you get this:

```
✓ pack     my-package-1.2.0.tgz, installed in an empty project
✓ files    7 files, and all of them belong there
✗ import   Cannot find package 'nanoid' imported from node_modules/my-package/dist/index.js
           Your code needs it, so it belongs in "dependencies".
           Your own tests find it anyway, because it is installed here.
✓ types    right in TypeScript 5.9.3 and 7.0.2, for Node and for bundlers like Vite

Do not publish this yet.
```

Lint, types and the normal tests are all green in that case.

I made 15 mistakes in this template, one at a time, to see what notices them. Lint, types and tests found 4. The other 11 only showed up in the empty project. [Here are all 15](docs/mistakes.md), with what your users would get.

## Make your package

You need [Node](https://nodejs.org) 22.12 or newer, git, and a GitHub account.

1. **Make a repository.** [This link](https://github.com/new?template_name=ts-package-template&template_owner=komaromiGyorgy) opens GitHub, with the template already chosen. Give it the name of your package.

2. **Get it on your computer.**

   ```sh
   git clone https://github.com/you/your-package
   cd your-package
   npm install
   ```

3. **Make it yours.** This asks for the name, one sentence about it, your own name and the repository. It writes them everywhere, and deletes what only the template needs.

   ```sh
   npm run setup
   ```

4. **Write your code.** The example is in `src/`, `test/` and the README. Put your own in its place. This runs the tests every time you save:

   ```sh
   npm run dev
   ```

5. **Check everything.** GitHub does the same when you push to `main`, and for every pull request.

   ```sh
   npm run check
   ```

6. **Publish it.** [This guide](docs/publish.md) goes from your npm account to your second version.

## What's in it

One small function, so you can see how things fit together:

```ts
import { formatBytes } from 'ts-package-template'

formatBytes(1536, { locale: 'en' }) // => '1.5 kB'
formatBytes(999_999, { locale: 'hu' }) // => '1 MB'
```

If a line in your README ends in `// =>`, it has to give exactly what comes after that. Strings need quotes, like here.

And four tools. Each one finds something that the others don't:

| Command | Tool | Notices, for example |
|---|---|---|
| `npm run lint` | [oxlint](https://oxc.rs/docs/guide/usage/linter) | an `await` that you forgot |
| `npm run types` | [TypeScript 7](https://www.typescriptlang.org) | a function that Node 22 doesn't have yet |
| `npm test` | [Vitest](https://vitest.dev) | a wrong result |
| `npm run test:package` | [one file](scripts/test-package.mjs), made for this | everything that's only wrong after you publish |

`npm run check` runs all four.

## The guides

- **[Publish it](docs/publish.md)**: the first version by hand, and every later one from GitHub, without a token.
- **[package.json, line by line](docs/package-json.md)**: what each line does, and what happens without it.
- **[15 mistakes](docs/mistakes.md)**: what your users get, and who notices.
- **[Change it](docs/change-it.md)**: a second import path, a command, Prettier, CommonJS. Also why they aren't in here.

## Good to know

- It only builds ES modules. `require()` can load them too, since Node 22.12.
- The release works the way [npm's docs](https://docs.npmjs.com/trusted-publishers) describe it. I tried all of it except the upload to npm, because I haven't published a real package with it yet.
- GitHub tests the template on Linux, Windows and macOS, and with Node 22.12, 24 and 26.

I told Claude Code what I wanted, and it wrote most of the code and text. The license is MIT. `npm run setup` puts your name there, because the package is yours.

For Vue components there's [vue-package-template](https://github.com/komaromiGyorgy/vue-package-template).
