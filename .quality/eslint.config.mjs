const SELECTOR_METHODS = [
  "querySelector", "querySelectorAll", "getElementById",
  "getAttribute", "setAttribute", "removeAttribute", "hasAttribute", "closest",
  "addEventListener"
];

export default [{
  files: ["scripts/js/**/*.js"],
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: "script",
    globals: {
      window: "readonly",
      document: "readonly",
      location: "readonly",
      fetch: "readonly",
      URL: "readonly",
      DOMParser: "readonly"
    }
  },
  rules: {
    "no-undef": "error",
    "no-unused-vars": "error",
    "no-var": "error",
    "prefer-const": "error",
    "eqeqeq": "error",
    "no-duplicate-imports": "error",
    "no-redeclare": "error",
    "no-eval": "error",
    "no-implied-eval": "error",
    "no-unreachable": "error",
    "no-magic-numbers": ["error", { "ignore": [-1, 0, 1], "ignoreArrayIndexes": true, "enforceConst": true }],
    "no-restricted-syntax": [
      "error",
      ...SELECTOR_METHODS.map(method => ({
        selector: `CallExpression[callee.property.name="${method}"] > Literal.arguments`,
        message: "Use a named selector, event or attribute constant."
      }))
    ]
  }
}];
