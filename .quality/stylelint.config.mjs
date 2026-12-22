export default {
  rules: {
    "block-no-empty": true,
    "color-no-invalid-hex": true,
    "declaration-block-no-duplicate-properties": true,
    "declaration-block-no-duplicate-custom-properties": true,
    "no-duplicate-selectors": true,
    "property-no-unknown": true,
    "declaration-property-value-disallowed-list": {
      "/^(?!--)/": ["/#[0-9a-fA-F]{3,8}\\b/"]
    }
  }
};
