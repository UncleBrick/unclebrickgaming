# Uncle Brick Gaming

Official gaming website of Richard “Uncle Brick” Tester.

- Website: https://unclebrickgaming.com
- GitHub Pages mirror: https://unclebrick.github.io/unclebrickgaming
- YouTube: https://www.youtube.com/@unclebrick6169

## Deploy the redesigned site

1. Keep the original repository as a backup (or create a Git branch).
2. Extract the ZIP. Upload the **contents** of the `unclebrickgaming-main` folder to the existing repository root, where `index.html` and `CNAME` already live. Do not add an extra nested folder.
3. Retain the existing GitHub Pages source/branch settings. The included `CNAME` preserves the custom domain.
4. Commit the updates and wait for the existing Pages deployment to finish.

The site uses ordinary static HTML, CSS and JavaScript: no build command, dependencies, paid services, advertising, analytics, or runtime API keys. All site navigation and existing links work without JavaScript on desktop; JavaScript enhances the mobile menu and map viewer.

## Applying the video-player update

Upload the contents of this update archive over the existing redesigned site, keeping all unchanged files. It contains only new or changed files, including the HTML pages whose shared sidebar now includes Horizon Zero Dawn. Do not delete existing assets, CSS, or CNAME.

## Applying this complete Battle-Tested website package

This ZIP is self-contained, including the original site styling, mobile navigation and map viewer scripts, brand assets, Korriban maps, and all four new planetary guides. Extract the entire ZIP before opening `index.html` locally. To deploy, copy the **contents** of the `unclebrickgaming-main` folder to the existing GitHub repository root where `CNAME` lives. Overwrite matching website files; keep unrelated repository files and any independent newer changes. Commit, deploy, then hard-refresh to load the updated stylesheet URLs.

The existing Korriban page URL is unchanged. Five planetary guides are grouped by Galactic Republic and Sith Empire; the four new planetary guides link to the published SWTOR Venture playlist while their individual videos are in production. When the videos are published, replace each production notice with its direct video or playlist embed and link.

## Structure

- `index.html` – home and game index
- `games/swtor/` – SWTOR guide directory
- `games/swtor/korriban-battle-tested/` – written Korriban achievement walkthrough
- `games/final-fantasy-x/`, `games/final-fantasy-resonance/`, `games/minecraft/`, `games/godforge/`, `games/horizon-zero-dawn/` – game collections
- `news/`, `exposes/`, `livestreams/`, `wallpapers/`, `about/` – sections for current and future content
- `assets/images/pc/ubg-header.png` – new responsive brand masthead; one image is reused on every screen
- `assets/images/guides/swtor/korriban/` – original map screenshots, plus guide artwork (displayed in guide; no map downloads are offered)
- `scripts/css/main.css` – shared responsive website styling
- `scripts/css/video-players.css` – responsive 16:9 YouTube playlist players
- `scripts/js/links.js` – centrally maintained direct YouTube links
- `scripts/js/main.js` – responsive navigation and map enlargement

## Adding content

Each game has its own static page; add new game directories or guide pages and link them from the relevant game overview and sidebar. The sidebar is written in each page so that direct URLs work on GitHub Pages. For a new article, add a page and link to it from the news or exposés index.

To add a direct playlist or video URL, edit the corresponding entry in `scripts/js/links.js`. Existing supplied links are also included directly in the HTML. Where the exact video or playlist URL was not provided, a clearly labeled YouTube search link is displayed instead. Add the older Minecraft playlist URLs and individual Korriban video links when available.

Embedded YouTube playlists use a responsive iframe with autoplay disabled. To change an embedded playlist, edit the iframe URL (video ID and playlist ID), its matching “Watch & comment on YouTube” link, and any corresponding entry in `scripts/js/links.js`. The latter link opens a separate tab. The Twitch page does not claim that a Twitch account is active.

The wallpapers section is reserved for original artwork. Game screenshots are shown in context for informational guides, not offered as downloads.

© 2026 Uncle Brick Gaming™. Game names, trademarks and in-game assets remain the property of their respective owners.
