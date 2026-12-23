# {{name}}

{{description}}

## Install

```sh
npm install {{name}}
```

## Use

```ts
import { formatBytes } from '{{name}}'

formatBytes(1536, { locale: 'en' }) // => '1.5 kB'
```

| Option | What it does | Default |
|---|---|---|
| `locale` | The language for the number and the unit | The language of the computer |
| `digits` | The most digits after the decimal point | `1` |

## License

MIT
