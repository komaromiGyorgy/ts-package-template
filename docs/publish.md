# Publish it on npm

You publish the first version by hand. After that GitHub does it, and you only approve.

You need:

- An account on [npmjs.com](https://www.npmjs.com/signup), with two-factor authentication. npm asks for it when you publish.
- npm 11.15 or newer. `npm --version` tells you. If yours is older, run `npm install -g npm@latest`.

## The first version

1. **Log in.**

   ```sh
   npm login
   ```

2. **Look at what would go out.** This runs all the checks, lists the files, and publishes nothing.

   ```sh
   npm publish --dry-run
   ```

3. **Publish it.** From now on everybody can install it.

   ```sh
   npm publish --access public
   ```

4. **Push it to GitHub,** if you haven't yet.

   ```sh
   git push
   ```

## Let GitHub do the next ones

You do this once. It tells npm that it can trust one workflow in your repository. So there's no token that somebody could steal.

1. **Connect them.** npm takes the name of the repository from your package.json.

   ```sh
   npm trust github --file release.yml --allow-stage-publish
   ```

2. **Turn off tokens.** On npmjs.com, open your package, then **Settings** and **Publishing access**. Choose **Require two-factor authentication and disallow tokens**.

3. **Publish the next version within two days.** npm forgets the connection if nothing comes through it by then. If that happens, delete it on npmjs.com and do step 1 again.

## Every new version

1. **Raise the number.** This changes package.json, makes a commit, and puts a tag on it.

   ```sh
   npm version patch
   ```

2. **Push it, with the tag.**

   ```sh
   git push --follow-tags
   ```

3. **Wait for GitHub.** It runs all the checks again. Then it puts the package on npm's waiting list, where nobody can install it yet.

4. **Approve it.** npm asks for your second factor. You can also do it on npmjs.com, under **Staged Packages**.

   ```sh
   npm stage list
   npm stage approve the-id-from-the-list
   ```

Step 4 is there for a reason. If somebody gets into your GitHub account, or if one of your tools is poisoned, they still can't publish.

### Which number

| What changed | Command | 1.4.2 becomes |
|---|---|---|
| Something works now that was broken | `npm version patch` | 1.4.3 |
| There's something new, and the old code still works | `npm version minor` | 1.5.0 |
| Somebody has to change their code | `npm version major` | 2.0.0 |

These count as a major change too, and they're easy to miss:

- You need a newer Node or a newer TypeScript than before.
- A type gets stricter, so code that was fine has an error now.
- You remove an import path from `exports`.

### A version to try out

```sh
npm version preminor --preid beta
git push --follow-tags
```

1.4.2 becomes 1.5.0-beta.0. Only people who ask for it get it, with `npm install your-package@beta`.

## If something goes wrong

| What you see | What it means |
|---|---|
| `ENEEDAUTH` in the release on GitHub | npm doesn't know this workflow. The names have to be exactly the same: the repository in package.json, and `release.yml`. |
| `The tag has to match the version` | You made the tag by hand. Use `npm version`, it does both. |
| `You cannot publish over the previously published versions` | This number is taken, also if it's still on the waiting list. Raise it again. |
| `402 Payment Required` | A name like `@you/package` is private at first. Add `--access public`. |

**A bad version is out?** Publish a better one, and put a warning on the bad one:

```sh
npm deprecate your-package@1.4.3 "This one has a bug, please use 1.4.4"
```

You can only delete a version in the first 72 hours, and only if no other package needs it. The number stays taken, even then. [npm's rules](https://docs.npmjs.com/policies/unpublish) have the details.
