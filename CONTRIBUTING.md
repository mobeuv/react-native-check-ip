# Contributing

Contributions are always welcome, no matter how large or small!

We want this community to be friendly and respectful to each other. Please follow it in all your interactions with the project. Before contributing, please read the [code of conduct](./CODE_OF_CONDUCT.md).

## Development workflow

This repository is an npm workspaces monorepo: the library lives at the root
and the Expo example app lives in [`example/`](/example/).

To get started with the project, run `npm install` in the root directory to
install the required dependencies for the library and the example:

```sh
npm install
```

Node.js `^22.13.0 || ^24.3.0 || >=26.0.0` is required (see `.nvmrc`).

While developing, you can run the [example app](/example/) to test your
changes. Any changes you make in your library's JavaScript code will be
reflected in the example app without a rebuild.

The example uses Expo SDK 59 (React Native 0.89). At the time of writing SDK
59 is still in beta (published under the npm `next` tag), so the example pins
the `59.0.x` line explicitly.

To start the packager:

```sh
npm run example -- start
```

To run the example app on Android:

```sh
npm run example -- android
```

To run the example app on iOS:

```sh
npm run example -- ios
```

To run the example app on Web:

```sh
npm run example -- web
```

### Native code

This library is pure JavaScript/TypeScript: there is no `android/`, `ios/`,
`cpp/` or podspec in this repository, and consumers never need `pod install`,
autolinking or a native rebuild to use it — in Expo (Expo Go or development
builds) or in bare React Native CLI apps.

The example is a managed Expo app, so its native projects are generated on
demand and are not committed:

```sh
npm run example -- prebuild
```

This generates `example/android/` and `example/ios/` from the current Expo
SDK / React Native version (New Architecture and bridgeless mode by default
on React Native 0.89). Both folders are gitignored; do not commit them.

### Smoke tests (Expo and bare)

Support for both Expo and bare React Native CLI is verified from the packed
tarball, the same artifact that would be published to npm:

```sh
npm run smoke
```

This packs the library, installs the tarball into a temporary Expo app and a
temporary bare React Native CLI app (both on React Native 0.89), type-checks
a component importing `getIp`/`CheckIp`, and bundles it with Metro for
Android and iOS. CI runs the same script.

Make sure your code passes TypeScript and ESLint. Run the following to verify:

```sh
npm run typecheck
npm run lint
```

To fix formatting errors, run the following:

```sh
npm run lint -- --fix
```

Remember to add tests for your change if possible. Run the unit tests by:

```sh
npm test
```

### Commit message convention

We follow the [conventional commits specification](https://www.conventionalcommits.org/en) for our commit messages:

- `fix`: bug fixes, e.g. fix crash due to deprecated method.
- `feat`: new features, e.g. add new method to the module.
- `refactor`: code refactor, e.g. migrate from class components to hooks.
- `docs`: changes into documentation, e.g. add usage example for the module..
- `test`: adding or updating tests, e.g. add integration tests using detox.
- `chore`: tooling changes, e.g. change CI config.

Our pre-commit hooks verify that your commit message matches this format when committing.

### Linting and tests

[ESLint](https://eslint.org/), [Prettier](https://prettier.io/), [TypeScript](https://www.typescriptlang.org/)

We use [TypeScript](https://www.typescriptlang.org/) for type checking, [ESLint](https://eslint.org/) with [Prettier](https://prettier.io/) for linting and formatting the code, and [Jest](https://jestjs.io/) for testing.

Our pre-commit hooks verify that the linter and tests pass when committing.

### Publishing to npm

We use [release-it](https://github.com/release-it/release-it) to make it easier to publish new versions. It handles common tasks like bumping version based on semver, creating tags and releases etc.

To publish new versions, run the following:

```sh
npm run release
```

### Scripts

The `package.json` file contains various scripts for common tasks:

- `npm run bootstrap`: setup project by installing all dependencies.
- `npm run typecheck`: type-check files with TypeScript.
- `npm run lint`: lint files with ESLint.
- `npm test`: run unit tests with Jest.
- `npm run smoke`: verify the packed tarball in temporary Expo and bare React Native CLI apps.
- `npm run example -- start`: start the Metro server for the example app.
- `npm run example -- android`: run the example app on Android.
- `npm run example -- ios`: run the example app on iOS.

### Sending a pull request

> **Working on your first pull request?** You can learn how from this _free_ series: [How to Contribute to an Open Source Project on GitHub](https://app.egghead.io/playlists/how-to-contribute-to-an-open-source-project-on-github).

When you're sending a pull request:

- Prefer small pull requests focused on one change.
- Verify that linters and tests are passing.
- Review the documentation to make sure it looks good.
- Follow the pull request template when opening a pull request.
- For pull requests that change the API or implementation, discuss with maintainers first by opening an issue.
