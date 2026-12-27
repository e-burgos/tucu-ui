# Changelog

All notable changes to `@e-burgos/tucu-ui-mcp` will be documented in this file.

<!-- Last updated: 2026-06-02 -->

## [0.17.1] - 2026-12-27

### Fixed

- restore Sonoma blur in builds and let apps own Tahoe table tokens
## [0.17.0] - 2026-12-27

### Added

- redraw the macOS Tahoe theme and add menu sections

### Changed

- tidy 0.16.0 changelog entry
## [0.16.0] - 2026-10-28

### Changed

- Document the tone tokens of tucu-ui 3.10.0: `tucu://tokens` Tones groups, `tucu://styling-overrides` without the `!important` advice for input `color` variants, changelog entry

## [0.15.0] - 2026-10-27

### Added

- installable tucu-ui-design skill (tucu-ui-skill bin) and MotionConfig reducedMotion in ThemeProvider (spec-e-burgos-002 cycle-05 TASK-003)
- tucu://design-guide, design-review prompt, style/motion/density params and marketing/auth page layouts (spec-e-burgos-002 cycle-05 TASK-001/002)

### Changed

- DataTable columnSizing/getRowLabel/getRowId in tucu://datatable; regenerate props
- design guide, design-review, design params, design skill and Motion & Density in docs and READMEs (spec-e-burgos-002 cycle-05 TASK-004)
## [0.14.0] - 2026-10-27

### Changed

- SplitModal sections/actions, SegmentedControl semantics and tooltipDefaults in MCP and tucu-docs (spec-e-burgos-002 cycle-04)
- MarketingLayout, SplitAuthLayout and DataTable mobileCards in MCP and tucu-docs (spec-e-burgos-002 cycle-04 TASK-004)
## [0.13.0] - 2026-10-27

### Added

- Modal closeTooltip/headerActions, BasicTable density tokens, Select neutral border/bg tokens (spec-e-burgos-002 cycle-03 TASK-008)

### Changed

- 3.7.0 components in MCP registry, tokens, changelog and tucu-docs (spec-e-burgos-002 cycle-03 TASK-005)
## [0.12.0] - 2026-10-27

### Changed

- registry, tokens and changelog for 3.6.0 Modal/Alert/BasicTable/Select/Tooltip props
- theme presets and ThemeScope docs, MCP registry/tokens/changelog for 3.6.0 (spec-e-burgos-002 cycle-02 TASK-005)
## [0.11.0] - 2026-10-27

### Added

- token-driven Tooltip/Skeleton/BasicTable, Card density and flex body, BasicTable density/cellDividers/rowHeight (spec-e-burgos-002 cycle-01)
- Select groups/xs/no re-select onChange, Tooltip size, controlled Collapse variants, extendClassMergeTokens (spec-e-burgos-002 cycle-01)
- JS entry without stylesheet imports, swiper CSS in theme, MCP registry for c00 props (spec-e-burgos-002 cycle-01 TASK-006/007)
## [0.10.0] - 2026-10-27

### Added

- `framework: "vite" | "next"` parameter (default `"vite"`) on `generate_component`, `generate_form`, `generate_page`, `generate_chart` and `generate_datatable`; `"next"` emits `'use client'` where needed, `NextThemeProvider` and `app/<route>/page.tsx` pages with client sections.
- Next.js guide (App Router, Tailwind v4, server/client boundary) in the quickstart, routing and shell resources, the README and the `theme-setup` prompt.

No breaking changes: output without `framework` is identical to 0.9.0.

## [0.9.0] - 2026-10-16

### Added

- es-AR i18n for ManualPagination/ColumnsVisibilityManager, AR phone and email validator fixes, per-action hidden, accessible Switch/Modal/header actions, AA contrast, layout pageTitle

### Changed

- release @e-burgos/tucu-ui@3.3.0
## [0.8.0] - 2026-10-15

### Changed

- document masks, validators, URL-synced tabs and toast API
- remove Netlify config and references

### Fixed

- unblock fly.io Docker build broken by npm peer resolution crash
## [0.7.0] - 2026-08-18

### Added

- index ExpandableSidebar and sync AdminLayout catalog entry with pinning API
- sidebar edge toggle with built-in persistence and adaptive content padding — Spec 07 rev 1.1
- document tucu-ui integration reality — styling-overrides and shell resources, catalog gaps closed — Spec 08
- add generate_datatable tool and tucu://datatable resource — Spec 06

### Fixed

- preserve item onClick handlers in menus and list container
## [0.6.3] - 2026-08-01

### Changed

- add from-scratch app setup, backgrounds and persistence
- document the ./fonts export and theme entry contents
- allow extra named imports in the DataTable example

### Fixed

- document BasicTable's mobile card layout
- describe BasicTable with its real column API
## [0.6.2] - 2026-07-16

### Changed

- bump @e-burgos/tucu-ui to ^2.8.1
- release @e-burgos/tucu-ui@2.8.1

### Fixed

- sync catalog/changelog with tucu-ui 2.8.1
- stop uncontrolled-to-controlled warning on date picker
## [0.6.1] - 2026-07-16

### Added

- add a tokens-only ./theme export for Tailwind consumers (WS2)
- switch CI publish to npm Trusted Publishing (OIDC)
- auto-detect NPM_TOKEN for --local-publish, no OTP needed
- consolidate publish scripts, move npm publish to CI
- extract demo/documentation pages into ui/tucu-docs
- add DataTable demo page and update navigation
- add DataTable component module to tucu-ui

### Changed

- fix stale MCP tool count and schemas on the MCP Server page
- document the ./theme export and fix the Home page's CSS setup guide
- bump @e-burgos/tucu-ui to ^2.8.0
- release @e-burgos/tucu-ui@2.8.0
- bump @e-burgos/tucu-ui to ^2.7.3
- release @e-burgos/tucu-ui@2.7.3
- replace react-use with native React implementations
- bump @e-burgos/tucu-ui to ^2.7.2
- release @e-burgos/tucu-ui@2.7.2
- release @e-burgos/tucu-ui@2.7.1
- release @e-burgos/tucu-ui@2.7.0
- add demo app preview launch config
- bump Nx to 22.7.7 (latest patch on the current major)
- resolve peer dependency warnings, bump to latest compatible
- record post-remediation packaging metrics
- record packaging baseline metrics
- add WS1 packaging & dependency hygiene implementation plan
- add tucu-ui audit remediation spec (37 findings, 6 workstreams)
- update @e-burgos/tucu-ui dependency to published ^2.6.0
- prepare release @e-burgos/tucu-ui@2.6.0 and @e-burgos/tucu-ui-mcp@0.6.0
- add DataTable to component registry and generation tools
- regenerate props metadata for datatable components

### Fixed

- sync catalog/quickstart/changelog resources with tucu-ui 2.8.0
- scan ui/tucu-docs for Tailwind classes too
- stop scanning third-party node_modules for Tailwind classes
- resolve typecheck errors in CodeBlock's lazy prismjs loading
- lazy-load prismjs in CodeBlock to fix dev-mode crash for consumers
- work around esbuild CJS-interop bug breaking react-use hooks
- enable per-module output so unused components tree-shake
- move datatable.css import to top of module
- roll up type definitions into a single index.d.ts
- honor --dry-run in publish-only mode
- verify dist artifacts exist before publishing
- drop non-standard style field and exports condition
- scope sideEffects to CSS files to enable tree-shaking
- replace lodash with lodash-es for ESM tree-shaking
- remove redundant react-router and @tanstack/table-core dependencies
- drop @e-burgos/tucu-ui-mcp from library runtime dependencies
- right button demo app
## [0.6.0] - 2026-06-02

### Added

- Registered `DataTable` component in the component registry with full prop documentation
- Extended `generation-tools` with DataTable code generation support: table scaffold, column definitions, pagination, sorting, and row actions patterns
- Updated `catalog` resource with DataTable component entry and updated tucu-ui library version reference (`2.5.0` → `2.6.0`)
- Updated `changelog` resource to reflect current release state

## [0.5.2] - 2026-05-29

### Fixed

- Resolved timingSafeEqual parameter type mismatch in express auth middleware
- Fixed out-of-rootDir compilation error by mapping library path directly to index.ts in base tsconfig

## [0.5.1] - 2026-05-29

### Changed

- Updated `theme` resource to document `themeConfigs` schema and state persistence
- Added `macos-tahoe` theme variant to `theme-setup` prompt
- Updated `catalog` resource with updated tucu-ui library version reference (`2.4.1` -> `2.5.0`)

### Fixed

- Resolved test failure in HTTP health check test by reading version dynamically from `package.json`

## [0.5.0] - 2026-05-28

### Added

- Registered 14 new settings-related components in the component registry: `SettingsButton`, `SettingsDrawer`, `SwitchMode`, `ThemeSwitcher`, `DefaultColorSettings`, `ColorDot`, `ColorSwatchModal`, `BackgroundPicker`, `DirectionSwitcher`, `LayoutSwitcher`, `RestoreDefaults`, `SettingsSectionHeading`, `SonomaAccentPicker`, `TahoeAccentPicker`, `ThemeVariantSwitcher`, and `SwitcherButton`

### Changed

- Expanded `routing` resource with comprehensive documentation: MFE routing patterns, standalone routing guide, route guards, lazy loading, nested routes, and integration examples
- Expanded `theme` resource with detailed token documentation, dark/light mode guide, macOS Sonoma/Tahoe theming patterns, and custom theme creation examples
- Updated `catalog` resource to reflect new settings components category

## [0.4.3] - 2026-05-25

### Changed

- Improve publish scripts with `--skip-git` flag support
- Update publish skill documentation

## [0.4.2] - 2026-05-24

### Changed

- update publish skill and mcp publish script

## [0.4.1] - 2026-05-24

### Added

- add macOS Tahoe components, update demo pages, and improve theming
- update MCP server resources, tools, generation, and agentic capabilities
- add HTTP transport, auth, Docker + CI/CD (Plan D)
- add resources, prompts + distribution config (Plan C)
- add generation tools + theme registry (Plan B)
- add MCP foundation — core + component discovery (Plan A)
- rewrite settings drawer with visual color editor
- extend color presets, BackgroundVariant, and theme store
- add clean layout variants for Sonoma and Tahoe
- add ThemeBackground component and background variants CSS
- add macOS Tahoe and Sonoma demo sections with playground examples
- add macOS Tahoe components, ColorCard, FeatureCard and theme variants
- add macOS Tahoe styles and update base CSS utilities
- sticky header, resizable columns, border fixes & theme improvements
- add macOS Tahoe showcase pages and Sonoma split
- add MacOSTahoeDockLayout and update component integrations
- add Tahoe components suite
- reorganize CSS into sonoma/ and tahoe/ subdirectories
- add macOS showcase sections and update demo components
- add data-tucu attributes to UI components
- update theme store, config, and providers
- add MacOSSonomaLayout and MacOSTahoeLayout
- add macOS components (toolbar, background, command-palette, window, sidebar)
- implement Sonoma & Tahoe CSS overrides
- add Inter and JetBrains Mono variable fonts
- other changes
- implement tahoe 26 design system
- update demo documentation for macOS Tahoe components
- update UI components for macOS Tahoe design language
- refactor all input components with macOS-aware styling helpers
- add macOS Tahoe variant to theme system
- implement macOS Sonoma 14 design system — Fases A-D
- add MacOS Showcase route to menu items
- add macOS component showcase page with all 8 sections
- implement Sonoma widget system and macOS layout
- add macOS theme variant as a switchable color scheme
- apply macOS/Apple design system tokens (v2)
- add charts system with 6 chart components
- add new UI components
- component improvements, Storybook removal, docs refactor & build optimization
- add 2.0.0 version - mfe support
- update input components
- update storybook
- publish tucu-ui beta version
- update ui documentation
- upgrade tucu-ui
- update text classes
- update tw utilities
- update tucu-ui tw classes
- add collapse classname prop
- improve mobile actions
- add test-lib app for testing lib purposes
- color system fixed
- improve code-block component
- migrate to pnpm
- update layout config
- update favicon 3 demo app
- update favicon 2 demo app
- update favicon demo app
- update redirect demo app
- update demo app
- resolve dependecies
- clean dependencies, add tailwind styles compatibility
- publish documetation
- update package
- migrate to tailwind v4

### Changed

- update agents, skills, README, and add prompt docs
- update workspace config, dependencies, and add publish scripts
- update menu items, eslint config, and vite setup
- clean up .cursor config and remove deprecated skills
- add MCP agentic server spec and aligned plans
- bump @e-burgos/tucu-ui dependency to ^2.0.11
- bump version to 2.0.11 and update CHANGELOG
- migrate demo pages to theme tokens + add BackgroundsSection
- migrate macOS components to theme tokens
- migrate border classes to border-border token
- wrap all layout variants with ThemeBackground
- bump version to 2.0.9
- add utility scripts for demo section generation
- update routing, redirects and menu items
- update dependencies, config and skill docs
- update READMEs with macOS Tahoe design system and 5 layouts
- add version 2.0.9 entry with macOS Tahoe changes
- update agent skills and IDE config files
- replace zip assets with extracted SVG files for Dock and Menu Bar
- update test-lib menu items and eslint config
- remove unused image assets from library
- update macOS Tahoe spec, plan, and resource files
- update skills, agents, and copilot instructions
- implement macOS Tahoe (Sequoia 15) CSS design tokens
- add dependencies required by macOS Tahoe design system demo
- add spec and plan for macOS Tahoe (Sequoia 15) design system
- add v2.0.8 changelog and update README import-order notes
- bump version to 2.0.8, update dependencies and build config
- update breakpoints in MFE and standalone examples
- replace custom breakpoints in theme pages and providers
- replace custom breakpoints with arbitrary values
- update dependencies, tooling, and documentation
- add charts demo page and new component sections
- remove @headlessui/react dependency
- modal and drawer components
- gitignore
- new tucu-ui version
- nx version
- resolve tailwind 3
- update lib
- update lib
- add tucutable project

### Fixed

- add clean layout types and default backgroundVariant to none
- fix border color variables and remove circular references
- fix dropdown clipping in default theme
- rewrite with fixed positioning strategy
- update lockfile to use npm registry for tucu-ui
- use npm registry version for demo deploy on Netlify
- update auth forms, layouts, menus and misc components
- update line tokens to neutral gray scale for light/dark mode
- resolve tucu-ui build errors and add macOS to test-lib
- align macOS tokens with official Apple system color values
- update color references, breakpoints, and improve ToC button
- update hardcoded gray hex values to match new palette
- remove @theme namespace collisions and align gray palette with Tailwind v4
- component improvements and bug fixes
- layout components
- demo build
- tucu-ui router system
- resolve arbitrary values
- resolve responsive layout
- minor fix

## [0.4.0] - 2025-05-23

### Added

- **Generation tools**: `generate_component`, `generate_form`, `generate_page`, `generate_chart`, `search_icons`
- **8 MCP prompts**: create-component, create-form, create-page, debug-variant, migrate-component, theme-setup, accessibility-check, performance-review
- **12 resources** with `tucu://` URI scheme covering catalog, tokens, forms, routing, layouts, theme, charts, icons, migration, best-practices, changelog, and quickstart
- Fuzzy search for component lookups
- Code generation with automatic variant validation and safety warnings
- Form generation with Zod + react-hook-form patterns
- Theme-aware code generation (ThemeProvider wrapping)

### Security

- Bearer token authentication (`MCP_API_KEY`)
- Timing-safe token comparison
- Rate limiting (100 req/min per IP)
- Non-root Docker user

### Infrastructure

- Docker multi-stage build (node:22-alpine)
- Fly.io configuration with auto-stop/start machines
- Health check endpoint (`GET /health`)
- Streamable HTTP transport for remote access

## [0.3.0] - 2025-05-15

### Added

- HTTP server with Express 5 (`http-server.ts`)
- Rate limiter middleware
- Auth middleware with constant-time comparison
- Docker support (Dockerfile + docker-compose.yml)
- Fly.io deployment config (`fly.toml`)
- Client configuration examples (VS Code, Cursor, Claude Desktop, remote HTTP)

## [0.2.0] - 2025-05-10

### Added

- Component tools: `list_components`, `get_component`
- Component registry with 95+ entries
- Theme registry with color presets and layout variants
- Form patterns registry
- Icon registry (97 native + 1500+ Lucide)
- Fuzzy search utility

## [0.1.0] - 2025-05-05

### Added

- Initial MCP server scaffold
- Stdio transport entry point
- Server factory (`createMcpServer`)
- Project structure with TypeScript, Vitest, and Nx integration
