# Custom Fonts Folder

By default, this website loads **Cormorant Garamond**, **Playfair Display**, **Plus Jakarta Sans**, and **JetBrains Mono** from Google Fonts (with graceful offline system fallbacks such as `Georgia`, `system-ui`, and `Consolas` / `Courier New`).

If you want to self-host fonts for 100% offline use:
1. Place `.woff2` files here (e.g. `CormorantGaramond-Regular.woff2`, `PlusJakartaSans-Regular.woff2`, `JetBrainsMono-Bold.woff2`).
2. Add matching `@font-face` rules at the top of `style.css`.
