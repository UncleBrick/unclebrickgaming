# Website quality checks

This directory is development tooling, not part of the public navigation.
Install Node.js 20.19+ (Node 22 LTS or later recommended) and npm.

From the website root:

```sh
npm --prefix .quality install
npm --prefix .quality run verify
```

The first command installs the pinned direct dependency versions and
generates a lockfile; retain that lockfile for later reproducible
`npm ci` runs. Do not commit node_modules.

- ESLint: explicit named selectors, attributes and event names;
  undefined variables, unreachable code, unsafe eval, and magic numbers.
- Stylelint: CSS syntax, undeclared/unknown properties, duplicate
  declarations/selectors, valid hex values, and no raw hex color values
  outside custom-property declarations.
- Node built-in tests: a single shared component loader, nested-site asset resolution, selection/highlighting,
  independent offline fallbacks, mobile toggle, configured links and map-dialog events.
- HTML architecture regression: scan all content pages for exactly one reference
  to each canonical header, sidebar and footer; reject copied component markup
  and verify that the visible website version is defined only in footer.html.

CSS custom properties are the design configuration. Shared colors and
repeated control dimensions are named; one-off layout values, structural
ratios, and CSS media-query breakpoints remain explicit CSS design values.
Custom properties cannot be used as standard CSS media query thresholds.
The targeted HTML regression catches this specific type of duplication; semantic duplication elsewhere and broader SOLID/DRY architecture still require human review.

The Node regression tests can be run without installing ESLint or Stylelint:

```sh
node --test .quality/tests/site.test.mjs
```

Lint dependencies were not available in the development environment, so
run the complete verify command before committing this revision.
