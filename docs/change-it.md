# Change it

The template is small on purpose. This page shows how to add what you miss, and says why it isn't there from the start.

## A second import path

So people can write `import { units } from 'your-package/units'`.

1. Make the file, for example `src/units.ts`.
2. Add it to `exports` in package.json. Until now there was only one path. With two, it looks like this:

   ```json
   "exports": {
     ".": "./dist/index.js",
     "./units": "./dist/units.js"
   }
   ```

3. Show it in your README. Then the package check tries it too.

## A command

So people can write `npx your-package 1536`.

1. Your command needs the types of Node.

   ```sh
   npm install -D @types/node
   ```

   In tsconfig.json, change `"types": []` to `"types": ["node"]`.

2. Make `src/cli.ts`. The first line has to stay the first line.

   ```ts
   #!/usr/bin/env node
   import { formatBytes } from './index.ts'

   console.log(formatBytes(Number(process.argv[2])))
   ```

3. Name it in package.json.

   ```json
   "bin": "./dist/cli.js"
   ```

4. Try it like a user. `--keep` leaves the empty project there and prints where it is.

   ```sh
   npm run test:package -- --keep
   cd the-folder-it-prints
   npx your-package 1536
   ```

## Something that only Node has

Like reading a file, or `process`. Do step 1 from "A command".

**Why it isn't here:** without it, TypeScript notices if your code would break in a browser.

## Something that only browsers have

Like `document`. In tsconfig.json, change `lib` to `["es2023", "dom"]`.

**Why it isn't here:** without it, TypeScript notices if your code would break in Node.

For components there's [vue-package-template](https://github.com/komaromiGyorgy/vue-package-template). It runs its tests in a real browser.

## Prettier

```sh
npm install -D prettier
npx prettier --write . --no-semi --single-quote --print-width 120
```

**Why it isn't here:** it makes code look the same, but it doesn't find mistakes. The three options are how the code here is written.

## A changelog file

GitHub writes notes for each release, from your pull requests and commits. If you also want a file, use [Changesets](https://github.com/changesets/changesets).

**Why it isn't here:** you'd have to write something for each change, and that's a lot for a small package.

## CommonJS

You probably don't need it. `require()` can load your package since Node 22.12, and `npm run test:package` proves it. Node's own guide says to [publish only one format](https://nodejs.org/en/learn/modules/publishing-a-package).

You need it if your users are on an older Node. Then build with [tsdown](https://tsdown.dev) and not with `tsc`:

1. Install it, with two tools that check this kind of package.

   ```sh
   npm install -D tsdown publint @arethetypeswrong/core
   ```

2. Make `tsdown.config.ts`. It also writes `exports` in your package.json.

   ```ts
   import { defineConfig } from 'tsdown'

   export default defineConfig({
     entry: 'src/index.ts',
     format: ['esm', 'cjs'],
     dts: true,
     exports: true,
     publint: true,
     attw: { profile: 'node16', level: 'error' },
   })
   ```

3. In package.json, change `build` to `"build": "tsdown"`.

**Why it isn't here:** with two formats, an app can end up with two copies of your package at the same time. If your package remembers something, each copy remembers something else.

## Why `tsc` builds it

`tsc` turns each file into JavaScript and writes its types, and that's all a library needs. A bundler like Vite is for the app, and your users have their own. It's also one tool less that can break or go out of date.
