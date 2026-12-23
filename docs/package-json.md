# package.json, line by line

Your users depend on these lines. The commands under `scripts` are only for you.

```json
{
  "name": "your-package",
  "version": "0.1.0",
  "repository": { "type": "git", "url": "git+https://github.com/you/your-package.git" },
  "type": "module",
  "exports": "./dist/index.js",
  "files": ["dist"],
  "sideEffects": false,
  "engines": { "node": ">=22.12" }
}
```

## The lines that matter

| Line | What it does | What happens if it's wrong |
|---|---|---|
| `type` | Says that your `.js` files are ES modules | You can't build it, TypeScript gives you an error |
| `exports` | Lists what people can import. The rest is private, so you can rename it any time | `Cannot find module` |
| `files` | Lists what goes into the package. README, LICENSE and package.json always do | Without it, they get your tests, but not your code |
| `sideEffects` | `false` lets bundlers like Vite leave out what nobody uses | Your code disappears from their app |
| `engines` | The oldest Node that you promise. GitHub tests exactly this one | People with an older Node get no warning |
| `repository` | Has to be your repository on GitHub | npm refuses the release |

**You don't see a line for the types.** TypeScript finds them on its own, because `dist/index.d.ts` is next to `dist/index.js`.

**Careful with `sideEffects`.** It's a promise: importing a file does nothing by itself. If one of your files changes something global, name it: `"sideEffects": ["./dist/setup.js"]`.

## Where does a package go?

| You need it because | Put it in | Command |
|---|---|---|
| your code imports it | `dependencies` | `npm install that-package` |
| your types mention it | `dependencies` | `npm install that-package` |
| your users have it already, and there can only be one, like React or Vue | `peerDependencies` | `npm install --save-peer that-package` |
| you test or build with it | `devDependencies` | `npm install -D that-package` |

If your code or your types need a package, and it's only in `devDependencies`, `npm run test:package` tells you.

## The scripts that run on their own

| Script | When it runs | What it does |
|---|---|---|
| `prebuild` | before each build | Deletes the old `dist`, so a file that you removed doesn't go out again |
| `prepack` | before npm packs the package | Builds it, so you can't publish an old build |
| `prepublishOnly` | before `npm publish` | Runs `npm run check` |

## The other files

- **`tsconfig.json`** checks your code. `"types": []` is there so that TypeScript notices if you use something that only Node has. When you import one of your own files, write its ending too, like `./format-bytes.ts`. The build turns that into `.js`.
- **`tsconfig.build.json`** builds it. It leaves out the tests.
- **`.npmrc`** makes npm wait: it only installs versions that are at least a week old. When somebody hacks a package, the bad version is usually gone by then, [in 8 of 10 attacks](https://blog.yossarian.net/2025/11/21/We-should-all-be-using-dependency-cooldowns). npm knows this setting since version 11.10. If you need a newer version right away, for example because it fixes a security problem, add `--min-release-age=0` to `npm install`.
