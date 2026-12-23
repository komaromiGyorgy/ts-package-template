# 15 mistakes, and who notices them

I took the template and made one mistake at a time. After each one I ran the four commands, and wrote down who noticed.

<!-- table -->
| The mistake | What your users get | Who notices |
|---|---|---|
| You forget an `await` | An error in your package stops their whole server | `lint` |
| You use something that your oldest Node doesn't have | `RegExp.escape is not a function` | `types` |
| You use `process`, and somebody uses your package in a browser | `process is not defined` | `types` |
| A result is wrong | Minus 1536 bytes are "-1,536 byte" and not "-1.5 kB" | `test` |
| You import a package that only your tools installed | `Cannot find package 'nanoid'` | `test:package` |
| Your types come from a package in `devDependencies` | Those types are `any` | `test:package` |
| `files` is missing in package.json | They get your tests, but not your code | `test:package` |
| `exports` points to a file that isn't there | `Cannot find module` | `test:package` |
| The README shows an import path that isn't in `exports` | `Package subpath './units' is not defined` | `test:package` |
| There is an `await` outside of a function | `require()` can't load your package | `test:package` |
| The build writes no types | Everything is `any` | `test:package` |
| Your types need a newer TypeScript than your users have | `Cannot find namespace 'Temporal'` | `test:package` |
| You import `./format-bytes` without `.ts`, in "bundler" mode | `Cannot find module` in Node | `test:package` |
| You rename an option, and the README shows the old name | They copy an example that doesn't work | `test:package` |
| You change a result, and the README shows the old one | They get something else than you promise | `test:package` |
<!-- end -->

If TypeScript notices something, the package can't be built either. So `test:package` stops there too.

## How to read this

- **Most of them look fine on your computer.** Your tests use the files in `src/`, and they find every package that's installed there. Your users have neither.
- **I picked these mistakes.** They happen to real packages, but the numbers don't say how often.
- **They run again after every change.** The code for it is in [test-template.mjs](../template/test-template.mjs). If one of them gets through, the run on GitHub fails.

## What nobody notices

These are still your job:

- **You break something in a small version.** You remove a function, and only raise the last number. [This table](publish.md#which-number) helps.
- **An explanation in your README is wrong.** Only the code runs, not the sentences.
- **You mark a file as free of side effects, and it isn't.** More about that under [`sideEffects`](package-json.md#the-lines-that-matter).
