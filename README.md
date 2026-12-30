<p align="center">
  <img src="./assets/banner.png" alt="react-native-check-ip">
</p>
<p align="center">
  <a href="https://tldrlegal.com/license/mit-license"><img src="https://img.shields.io/:License-MIT-blue.svg" alt="MIT License"></a>
</p>

Get public IP address using trusted APIs in React Native.

This is a pure JavaScript/TypeScript library: it has **no native code, no
runtime dependencies and no Expo dependency**. It works the same way in Expo
apps and in bare React Native CLI apps.

## Requirements

- `react-native >= 0.70` (peer dependency). Developed and tested against
  React Native 0.89.1 with React 19.3.
- `react` (peer dependency, any version — the library does not import React).
- For development of this repository: Node.js `^22.13.0 || ^24.3.0 || >=26.0.0`
  (the range required by React Native 0.89).

## Installation

### Expo

```sh
npx expo install @mobeuv/react-native-check-ip
```

No config plugin is needed, and no native rebuild is required: the library
works in Expo Go and in development builds. The example app in this
repository runs on Expo SDK 59 (React Native 0.89).

### React Native CLI (bare)

```sh
npm install @mobeuv/react-native-check-ip
# or
yarn add @mobeuv/react-native-check-ip
```

There is no native module to link, so **no `pod install`, no autolinking step
and no native rebuild** are required after installing.

## Usage

```js
import { getIp } from '@mobeuv/react-native-check-ip';

// ...
const result = await getIp();
```

TypeScript types are included:

```ts
import { getIp } from '@mobeuv/react-native-check-ip';
import type { CheckIp } from '@mobeuv/react-native-check-ip';

const result: CheckIp = await getIp();
```

## Response

|            | Parameter                                                                                                                                | Support     | Type    |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------- |
| message    | Returns success message or error message explaining the reason.                                                                          | Android/IOS | String  |
| ipv4       | Returns a public or local ipv4.                                                                                                          | Android/IOS | String  |
| isError    | Returns positive if there was an error to obtain the public ip.                                                                          | Android/IOS | Boolean |
| isPublicIp | Returns true if the ipv4 is a public ip, this only occurs if no errors have occurred.                                                    | Android/IOS | Boolean |
| isLocalIp  | Returns true if the ipv4 is a local ip, this only occurs if it has not been possible to obtain the public ip using all the apis + retry. | Android/IOS | Boolean |
| origin     | Returns who was responsible for providing ipv4. This can be AWS, IPIFY or Local (In case there was an error and ipv4 is localhost)       | Android/IOS | String  |

## Workflow

This lib tries to get public ipv4 using two public apis, having the AWS api as a priority and IPIFY as a secondary one, if both return an error or are unavailable, a new attempt will be made by calling the AWS API again. If all calls result in errors, Localhost IPv4 (127.0.0.1) is returned.

Each request uses the platform `fetch` with a 5 second timeout, and responses
are only accepted when they are valid IPv4 addresses.

In the future we can add new APIs as a fallback, but we must always guarantee the highest availability rate and use APIs without usage limits.

## Contributing

See the [contributing guide](CONTRIBUTING.md) to learn how to contribute to the repository and the development workflow.

## License

MIT

---

Made with [create-react-native-library](https://github.com/callstack/react-native-builder-bob)
