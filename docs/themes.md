# Themes

Themes are JSON files validated against `theme.schema.json`. Built-ins: **Glass Light** and **Glass Dark**. The Appearance sheet also offers **System**, which follows the OS light/dark setting.

## Add your own

1. Appearance → *Open themes folder* (created on first use; it also contains `theme.schema.json.txt` and `example-sunset.json.disabled`).
2. Copy the example, rename it to `something.json`, edit it.
3. Appearance → *Reload themes*. Invalid files are listed with the validation errors and do not affect other themes. A user theme with a built-in's `id` overrides it.

## Fields

| Group | Keys |
|---|---|
| root | `id`, `name`, `author`, `kind` (`light`\|`dark`) |
| `colors` | `text`, `textMuted`, `accent`, `accentText`, `danger`, `success`, `border`, `highlight`, `shadow`, `backdrop` (2–5 gradient colours) |
| `glass` | `blur` (px), `saturation`, `opacity`, `opacityStrong`, `noise` |
| `radius` | `sm`, `md`, `lg`, `pill` |
| `fonts` | `ui`, `mono`, `sizeBase` |
| `spacing` | `unit`, `gap`, `pad` |
| `motion` (optional) | `durationMs`, `easing` |

Each value becomes a CSS custom property (for example `--blur`, `--radius-lg`).
