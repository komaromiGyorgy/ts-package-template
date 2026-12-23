# Working on {{name}}

You need Node 22.12 or newer. Start with `npm install`.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the tests every time you save |
| `npm run check` | Runs everything that GitHub runs too: lint, types, tests, and the package check |
| `npm run test:package` | Only the package check. It packs the package, installs it in an empty project, and runs the examples from the README there |

- The code is in `src/`, and the tests are in `test/`.
- When you import one of your own files, write its ending too: `./other-file.ts`.
- The examples in the README are tests too. A line that ends in `// => 3` has to give exactly 3. Strings need quotes: `// => 'three'`.

## Publish a new version

1. Commit your changes.
2. Run `npm version patch`. Use `minor` if there is something new, and `major` if somebody has to change their code.
3. Run `git push --follow-tags`. GitHub checks the package again and uploads it to npm, but nobody can install it yet.
4. Run `npm stage list`, and then `npm stage approve` with the id from that list. You can also approve it on npmjs.com, under "Staged Packages".

The first version needs a few steps more. They're in the guides of the template that this package started from:

- [Publish it](https://github.com/komaromiGyorgy/ts-package-template/blob/main/docs/publish.md)
- [package.json, line by line](https://github.com/komaromiGyorgy/ts-package-template/blob/main/docs/package-json.md)
- [Change it](https://github.com/komaromiGyorgy/ts-package-template/blob/main/docs/change-it.md): a second import path, a command, CommonJS
