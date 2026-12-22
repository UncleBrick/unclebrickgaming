# Uncle Brick Gaming

Official gaming website of Richard “Uncle Brick” Tester.

- Website: https://unclebrickgaming.com
- GitHub Pages mirror: https://unclebrick.github.io/unclebrickgaming
- YouTube: https://www.youtube.com/@unclebrick6169

## Deploy this complete website package

1. Keep the existing repository and your personal backup safe.
2. Extract the entire ZIP. Use Website Manager (updated to allow all three shared components) or another local HTTP server to preview the site. Opening index.html directly with file:// cannot reliably load shared HTML.
3. Copy the contents of the extracted website folder to the GitHub Pages repository root, where `index.html` and `CNAME` already live. Do not add another nested website folder.
4. Keep the existing Pages source and branch settings. Commit, allow Pages to deploy, then hard-refresh.

This archive contains the full static site and all required assets, CSS and JavaScript. It retains the custom domain, Google verification file, robots.txt and sitemap.xml. Private planning PDFs and the older duplicate site in the backup are not part of the deployable site.

Six Battle-Tested planetary guides cover 29 named enemies: Tython, Ord Mantell, Coruscant, Korriban, Hutta and Dromund Kaas. Hutta and Dromund Kaas have their own published video players. Other existing video links and production notices are unchanged.

Community is a set of static placeholders: Gaming Journal, Upcoming Projects, Gaming Calendar, Community Polls and Video Suggestions. These pages use noindex, follow and are not in the sitemap until ready for publication. No accounts, forms, poll storage or backend are active.

## Structure

- `header.html` – shared banner and social links
- `sidebar.html` – shared navigation
- `footer.html` – shared copyright, disclaimer and visible website version
- `index.html` – home and game index
- `games/swtor/` – SWTOR guide directory
- `games/swtor/*-battle-tested/` – written planetary achievement walkthroughs
- `community/` – community overview and future content pages
- `games/final-fantasy-x/`, `games/final-fantasy-resonance/`, `games/minecraft/`, `games/godforge/`, `games/horizon-zero-dawn/` – game collections
- `news/`, `exposes/`, `livestreams/`, `wallpapers/`, `about/` – sections for current and future content
- `assets/images/pc/ubg-header.png` – new responsive brand masthead; one image is reused on every screen
- `assets/images/guides/swtor/` – original map screenshots and guide artwork
- `scripts/css/main.css` – shared responsive website styling
- `scripts/css/video-players.css` – responsive 16:9 YouTube playlist players
- `scripts/js/links.js` – centrally maintained direct YouTube links
- `scripts/js/main.js` – shared component loading, responsive navigation and map enlargement

## Quality checks

Run `node --test .quality/tests/site.test.mjs` to check shared markup and site behavior. See .quality/README.md for the full lint and test commands.

## Adding content

Each game has its own static page; add new game directories or guide pages and link them from the relevant game overview and sidebar. Every content page references the three shared components using relative data-component-src attributes. When adding a page, copy the lightweight component placeholders and adjust the relative URLs. Edit the shared files, not individual page shells, to change site-wide markup. The public website version lives in footer.html; update it for each website release. On a failed component request (including file:// restrictions), the original fallback link remains. For a new article, add a page and link to it from the news or exposés index.

To add a direct playlist or video URL, edit the corresponding entry in `scripts/js/links.js`. Existing supplied links are also included directly in the HTML. Where the exact video or playlist URL was not provided, a clearly labeled YouTube search link is displayed instead. Add the older Minecraft playlist URLs and individual Korriban video links when available.

Embedded YouTube playlists use a responsive iframe with autoplay disabled. To change an embedded playlist, edit the iframe URL (video ID and playlist ID), its matching “Watch & comment on YouTube” link, and any corresponding entry in `scripts/js/links.js`. The latter link opens a separate tab. The Livestreams page links to both YouTube and Twitch.

The wallpapers section is reserved for original artwork. Game screenshots are shown in context for informational guides, not offered as downloads.

© 2026 Uncle Brick Gaming™. Game names, trademarks and in-game assets remain the property of their respective owners.
