# Working on {{name}}

You need Node 22.12 or newer. Start with `npm install`.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the tests every time you save |
| `npm run check` | Runs everything that GitHub runs too: lint, types, tests, and the package check |
| `npm run test:package` | Only the package check. It packs the package, installs it in an empty project, and runs the examples from the README there |

The code is in `src/`, the tests are in `test/`. The examples in the README are tests too: a line that ends in `// => 3` has to give exactly 3.

## Publish a new version

1. Run `npm version patch`. Use `minor` if there is something new, and `major` if somebody has to change their code.
2. Run `git push --follow-tags`. GitHub checks the package again and puts it on npm's waiting list.
3. Approve it with `npm stage approve`, or under "Staged Packages" on npmjs.com.

The very first version needs a few steps more. They are in [the guide of the template](https://github.com/komaromiGyorgy/ts-package-template/blob/main/docs/publish.md).
