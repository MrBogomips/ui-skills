# ui-tokens tailoring

Choices of this project for the design tokens. Written by the ui-tokens skill; the block below is read by scripts.

```yaml settings
tokens_tool: terrazzo
tokens_resolver: tokens/tokens.resolver.json
tokens_out: src/tokens
primitive_token_prefixes: [color-palette-, space-scale-]
```

## Notes

Light is the default theme; dark follows the system setting unless the page sets `data-theme`.
