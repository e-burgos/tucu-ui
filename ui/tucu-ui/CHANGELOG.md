# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.11.1] - 2026-12-27

### Fixed

- restore Sonoma blur in builds and let apps own Tahoe table tokens
## [3.11.0] - 2026-12-27

### Added

- redraw the macOS Tahoe theme and add menu sections
## [3.10.1] - 2026-11-13

### Fixed

- closing leaves no stray timer and reopening mid-close keeps it open (FIX-e-burgos-003-002) (#48)
## [3.10.0] - 2026-10-28

### Added

- tone maps read tokens instead of dark: utilities (spec-e-burgos-003 cycle-01)

### Changed

- open spec-e-burgos-003 cycle-01 (tone tokens)
## [3.9.1] - 2026-10-27

### Fixed

- DrawerContainer content receives pointer events (FIX-e-burgos-002-001)
## [3.9.0] - 2026-10-27

### Added

- DataTable columnSizing fill, getRowLabel/getRowId accessible names, FilterBar filter names (spec-e-burgos-002 cycle-05 TASK-006)
- installable tucu-ui-design skill (tucu-ui-skill bin) and MotionConfig reducedMotion in ThemeProvider (spec-e-burgos-002 cycle-05 TASK-003)

### Changed

- DataTable columnSizing/getRowLabel/getRowId in tucu://datatable; regenerate props
## [3.8.0] - 2026-10-27

### Added

- SplitModal per-section selection/sidebarActions/info items, SegmentedControl tabs/nav semantics, tooltipDefaults, aligned SplitModal maxHeight (spec-e-burgos-002 cycle-04 TASK-006)
- MarketingLayout, SplitAuthLayout and DataTable mobileCards (spec-e-burgos-002 cycle-04)

### Changed

- SplitModal sections/actions, SegmentedControl semantics and tooltipDefaults in MCP and tucu-docs (spec-e-burgos-002 cycle-04)
## [3.7.0] - 2026-10-27

### Added

- Modal closeTooltip/headerActions, BasicTable density tokens, Select neutral border/bg tokens (spec-e-burgos-002 cycle-03 TASK-008)
- Button square, Input endAdornment/shortcut, Badge micro, Tooltip lazy, --color-page out of @theme collision (spec-e-burgos-002 cycle-03 TASK-007)
- SplitModal, SplitModalWizard, ConfirmDialog, GlassPanel, StateBadge, InlineNotice, MoneyText, SafeImage, StatCard, SegmentedControl, FilterPill/FilterBar, AnimatedTabs, state views, Lightbox and Select 60-63 (spec-e-burgos-002 cycle-03)

### Changed

- 3.7.0 components in MCP registry, tokens, changelog and tucu-docs (spec-e-burgos-002 cycle-03 TASK-005)

### Fixed

- declare ThemeModeScript in the ./next type entry and guard it with a test
- ship assets/css/tokens in dist and fail check-built-imports on unresolved CSS @import
## [3.6.0] - 2026-10-27

### Added

- Modal overlay/close/header/size/useId/focus, Alert compact, BasicTable snug, Select hideLabel/neutral/Escape, Tooltip maxWidth, --tucu-* default tokens (spec-e-burgos-002 cycle-02 TASK-007)
- theme presets, ThemeScope with scoped portals, preset prop, styles-core and Next anti-flash script (spec-e-burgos-002 cycle-02)
## [3.5.0] - 2026-10-27

### Added

- token-driven Tooltip/Skeleton/BasicTable, Card density and flex body, BasicTable density/cellDividers/rowHeight (spec-e-burgos-002 cycle-01)
- Select groups/xs/no re-select onChange, Tooltip size, controlled Collapse variants, extendClassMergeTokens (spec-e-burgos-002 cycle-01)
- JS entry without stylesheet imports, swiper CSS in theme, MCP registry for c00 props (spec-e-burgos-002 cycle-01 TASK-006/007)
- primitives ergonomics, a11y and i18n (spec-e-burgos-002 cycle-01 TASK-002..005)
- cn with tailwind-merge across the library and i18n for dialog/access denied (spec-e-burgos-002 cycle-01 TASK-001)

### Fixed

- externalize every package.json dependency in the lib build; docs for c00 primitives (spec-e-burgos-002 cycle-01 TASK-007)
## [3.4.0] - 2026-10-27

### Added

- Next.js 16 App Router support via `@e-burgos/tucu-ui/next` (`NextThemeProvider`, ESM-only, optional peer `next >=16`); static export works.
- Navigation layer (`useTucuNavigation`) decoupled from react-router; links, active state and layouts resolve through the provider (react-router in Vite apps, `next/navigation` and `next/link` in Next).
- `'use client'` directive per ESM module, so components can be imported from Server Components.
- `apps/next-demo`: Next 16 static-export app consuming the built package, with an e2e check.

### Fixed

- SSR-safe hooks: no `window`/`document` access during server render.
- `DataTable` no longer reads `document` during render.

No breaking changes for 3.x Vite apps: the react-router entry, `ThemeProvider` and all existing exports behave as in 3.3.0.

## [3.3.0] - 2026-10-16

### Added

- macOS layouts (`MacOSSonomaLayout`, `MacOSTahoeLayout`, `MacOSTahoeDockLayout`) accept `pageTitle` to override the toolbar title.
- `Switch` `onLabel` / `offLabel` accept `null` to omit the track text; the defaults are translated (`SÍ`/`NO` in es, `OUI`/`NON` in fr).
- `validation.requiredEmail` message (es: "Ingresá un email.") and `datatable.columns | manageColumns | visibleColumns | showAll | hideAll`, `switch.on | off` messages in en/es/fr.

### Changed

- Complete Argentine landline numbers are formatted with `+54` (`+54 11 2345-6789`) instead of staying domestic; partial input is unchanged. A caret typed at the end of a masked field stays at the end after reformatting.
- DataTable row action `hidden` also accepts a boolean (`boolean | (row) => boolean`).
- macOS layout toolbar title: top-level menu items match nested routes (`/commerces/:id` → "Commerces") and there is no hardcoded "Overview" fallback (empty when nothing matches; use `pageTitle`).
- Solid `Button`, `Badge` and `Tooltip` colors use AA-contrast shades: success `green-700`, info `blue-600`, warning `yellow-700`, danger `red-600`, gray `gray-600` (white text).

### Fixed

- DataTable `ManualPagination` ("per page:", "1-5 of N") and `ColumnsVisibilityManager` strings follow `ThemeProvider lang` (es / es-AR render Spanish); pagination controls get aria-labels.
- `validatePhone({ phoneCountry: 'AR' })`, `mask="phone"`, `formatPhone` and `normalizePhone` accept the `0054 9 11 …` exit-code prefix like `+54`.
- `validateEmail` / `isValidEmail` / `Input type="email"` reject addresses over 254 characters or with a local part over 64; the required message for email is specific and translated.
- DataTable row action `hidden` is honored per action when a row has several actions; nothing is rendered when all are hidden.
- `Switch` exposes `role="switch"` and `aria-checked`.
- `Modal` traps Tab / Shift+Tab while open and restores focus to the previously focused element on close; Esc still closes it.
- DataTable header actions (sort, pin, hide) are reachable by keyboard: focusing a header reveals them.
- Regenerated props metadata.

## [3.2.0] - 2026-10-15

### Added

- **Input masks**: `<Input mask="phone" | "cuit" | "currency" | "number">` or a custom `MaskDefinition` (`createMask`). Phone defaults to Argentina (`+54 9 11 2345-6789`, `11 2345-6789`, trunk `0` and mobile `15` handled), other countries via `phoneCountry` / `registerPhoneCountry`, generic `INTL`. `unmask` emits the raw value (E.164 phone, CUIT digits, plain number string) while the field keeps showing the formatted text. `maskOptions` sets locale, decimals, prefix, negatives.
- **Built-in validators** with es/en/fr messages: `validateEmail`, `validatePhone`, `validateUrl`, `validateCuit` (check digit), `validateNumber`, `validateRequired`, `validateField`, `getValidationRules(type, { lang, required, phoneCountry })`, plus `isValidEmail`, `isValidUrl`, `isValidPhone`, `isValidCuit`, `formatPhone`, `normalizePhone`, `formatCuit`, `formatNumber`, `parseNumber`.
- `Input` validates `type="email" | "tel" | "url"`, phone/CUIT masks, `validationType` and `required` on blur by default (`autoValidate`, `validationMessage`, `onValidationChange`); `FormField` adds the inferred rules to react-hook-form and localizes `required: true` (`autoValidate` to opt out).
- `ThemeProvider lang` (`en` | `es` | `fr`, `es-AR`-style tags accepted) drives built-in strings: validation messages, aria labels, DataTable pagination and empty/error states, Select texts, date picker. `useTucuMessages()`, `useTucuLang()`, `getTucuMessages()` are exported.
- `useTabParam({ values, param, defaultValue, replace })` keeps any tab UI in the URL. `ParamTab` gains `paramName`, `defaultIndex`, `replace` and `onChange`.
- `showToast(message, { title, variant, timeout })`; `addToast` ids are optional.
- `Input type="date"` honors `min` / `max` (ISO) and defaults its locale to the theme lang.
- `--tucu-toast-bg | -fg | -fg-muted | -border | -shadow` CSS variables to restyle every toast renderer.

### Changed

- Toasts use an opaque surface in every theme (the Tahoe banner was a 72%-alpha glass); default `Toast` variants meet AA contrast (`destructive` red-600, `success` green-700, `warning` amber-400 with dark text, `info` blue-600).
- Toast dismiss buttons are labelled "Dismiss notification" (localized) instead of "Dismiss"; tests that query the old label need updating.
- `ParamTab` derives the selected tab from the URL on every render (no local state) and uses `TabList`'s responsive dropdown on xs/sm.
- Text controls show focus with a brand border; checkbox, radio, switch and file dropzone get a `:focus-visible` outline (it was globally removed).
- Input/Textarea error styling follows `aria-invalid` and `:user-invalid`, so pristine `required` fields are no longer red on load.
- Regenerated props metadata.

### Fixed

- Adding a toast restarted every other toast's timer; timers now run per toast and pause on hover/focus.
- `MacOSTahoeDockLayout` never mounted a toast renderer, so toasts were silent there.
- `ParamTab` kept a stale tab when the URL param was removed (back navigation, external links).
- Shared `layoutId` made the underline indicator jump between unrelated `TabGroup`s; mobile select ids collided across instances.
- Password toggle, date picker, Select options and FileInput delete fired twice on touch devices (`onTouchStart` + `onClick`).
- DataTable pagination buttons submitted enclosing forms; range text was wrong ("1-1 of 1 Rows" style math); row actions were unreachable by keyboard.
- Button `isLoading` still fired `onClick`/submit; Select had no accessible name or error wiring; Textarea dropped `required`; PinCode error border class did not exist; white solid Badge rendered white on white.
## [3.1.0] - 2026-08-18

### Added

- sidebar edge toggle with built-in persistence and adaptive content padding — Spec 07 rev 1.1
- pinnable ExpandableSidebar with controlled pin state and per-state logos — Spec 07

### Changed

- wrap emoji icons in accessible spans in sidebar tests

### Fixed

- preserve item onClick handlers in menus and list container
## [3.0.0] - 2026-08-01

### Added

- ship CSS only through explicit entry points
- collapse BasicTable rows into cards on small screens

### Changed

- regenerate props metadata for the BasicTable card props
- regenerate props metadata
- document BasicTable props with TSDoc
- tidy the @tanstack/react-table module augmentation
- drop non-null assertions in favour of real narrowing
- make the tucu-ui test suite lint-clean
- rename useGetCommonPinningStyles to getCommonPinningStyles

### Fixed

- show cached background images after a full refresh
- ship animation styles with the ./theme entry
- safelist semantic color utilities in compiled stylesheet
## [2.8.2] - 2026-07-17

### Changed

- sync canonical agent/prompt content with current implementation
- migrate to three-harness setup and clean up retired tool configs
- release @e-burgos/tucu-ui-mcp@0.6.2
- bump @e-burgos/tucu-ui to ^2.8.1

### Fixed

- point generate-props.ts at docs-kit/generated
- sync catalog/changelog with tucu-ui 2.8.1
## [2.8.1] - 2026-07-16

### Changed

- release @e-burgos/tucu-ui-mcp@0.6.1
- fix stale MCP tool count and schemas on the MCP Server page
- document the ./theme export and fix the Home page's CSS setup guide
- bump @e-burgos/tucu-ui to ^2.8.0

### Fixed

- stop uncontrolled-to-controlled warning on date picker
- sync catalog/quickstart/changelog resources with tucu-ui 2.8.0
- scan ui/tucu-docs for Tailwind classes too
## [2.8.0] - 2026-07-15

### Added

- add a tokens-only ./theme export for Tailwind consumers (WS2)

### Changed

- bump @e-burgos/tucu-ui to ^2.7.3

### Fixed

- stop scanning third-party node_modules for Tailwind classes
## [2.7.3] - 2026-07-15

### Changed

- replace react-use with native React implementations
- bump @e-burgos/tucu-ui to ^2.7.2

### Fixed

- resolve typecheck errors in CodeBlock's lazy prismjs loading
## [2.7.2] - 2026-07-15

### Fixed

- lazy-load prismjs in CodeBlock to fix dev-mode crash for consumers
## [2.7.1] - 2026-07-15

### Fixed

- work around esbuild CJS-interop bug breaking react-use hooks
## [2.7.0] - 2026-07-15

### Added

- auto-detect NPM_TOKEN for --local-publish, no OTP needed
- consolidate publish scripts, move npm publish to CI
- extract demo/documentation pages into ui/tucu-docs
- add DataTable demo page and update navigation
- add DataTable component module to tucu-ui

### Changed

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
## [2.6.0] - 2026-06-02

### Added

- **`DataTable` Component**: Full-featured data table module built on TanStack Table v8
  - `DataTable` — main generic component with `T extends TData` constraint
  - `DataTableProvider` — context provider (Zustand-backed) for table state management
  - `DataTableComponent` — inner rendering engine with full column/row virtualization support
  - `TableWrapper` — smart header container with title, search, column visibility manager, and right actions slots
  - `TableHead`, `TableRow`, `TableCell` — composable table structure components
  - `Pagination`, `ManualPagination`, `Footer` — pagination controls supporting client-side and server-side modes
  - `ColumnsVisibilityManager` — column show/hide dropdown with ghost button style
  - `StateTableHandler` — loading/empty/error state rendering
  - `SubComponentDataTable` — nested sub-table support within expanded rows
  - Column features: sorting, pinning (left/right), resizing, drag-and-drop reorder, visibility toggle, column search
  - Row features: row actions (view, edit, delete, download, open-new-tab, more), row selection (checkbox/radio), expandable rows with sub-components
  - Drag-and-drop contexts: `DragDropTableContext`, `DragDropContentContext`
  - Hooks: `useDataTableStore` (Zustand persist), `useColumns`, `useScrollableTable`, `useGetCommonPinningStyles`, `useComponentEventListener`
  - Helpers: `ExpandedColumn`, `RowActionsColumn`, `RowSelectionColumn`, `OffsetColumn`, `cn`, `convertColumns`, `theme`, `parseNumericValueToExport`
  - CSS module: `datatable.css` and `datatable/styles.css` with `--color-table-*` design tokens
  - TypeScript exports: `TData`, `DataTableProps`, `IOptionalDataTableProps`, `DataTableStore`, and 20+ additional interfaces and types
- **DataTable Demo Page**: Interactive documentation with 6 sections — Playground, Columns, Examples, DataFetching, Search, Documentation
- Updated `@e-burgos/tucu-ui-mcp` dependency to `^0.6.0`

### Fixed

- `DataTable` generic constraint changed from unconstrained `<TData>` to `<T extends TData>` to align with `DataTableComponent` type expectations
- `memo()` export cast updated to `as unknown as typeof DataTable` to resolve `IntrinsicAttributes` TypeScript resolution issue

## [2.5.0] - 2026-05-29


### Added

- Synchronized dependency on `@e-burgos/tucu-ui-mcp` to version `^0.5.1`.

### Fixed

- macOS theme active/inactive menu color inconsistencies on sidebar, navbar, and Table of Contents (TOC) items.
- Preserved theme settings configuration per `colorScheme` using Zustand `themeConfigInterceptor` middleware.

## [2.4.0] - 2026-05-28

### Added

- Modular settings system: `SettingsDrawer` has been split into dedicated sub-components for improved composability — `BackgroundPicker`, `ColorDot`, `ColorSwatchModal`, `DefaultColorSettings`, `DirectionSwitcher`, `LayoutSwitcher`, `RestoreDefaults`, `SettingsSectionHeading`, `SonomaAccentPicker`, `SwitcherButton`, `TahoeAccentPicker`, `ThemeIcons`, `ThemeSwitcher`, and `ThemeVariantSwitcher` are now individually exported from `@e-burgos/tucu-ui`
- `settings/index.ts` now exports all new settings sub-components

### Changed

- Refactored `SettingsDrawer` into thin orchestrator that composes the new modular sub-components
- Improved macOS Sonoma CSS: `macos-foundations.css` and `macos-inputs.css` updated with refined design tokens
- Improved macOS Tahoe CSS: `macos-foundations.css`, `macos-inputs.css`, and `macos-layouts.css` with layout consistency fixes
- Enhanced `DockTahoe` component with improved dock interactions, icons, and hover behaviors
- Improved `DrawerContainer`, `SidebarMenu`, and `Sidebar` dialog components for better macOS-aware behavior
- Simplified `CollapsibleMenu` — removed redundant logic for lighter bundle
- Improved `MenuItem` with updated aria and styling patterns
- Updated `CardTitle` with improved typography spacing
- Updated `MacOSTahoeDockLayout` and `LayoutContentTahoe` for alignment consistency

## [2.3.0] - 2026-05-25

### Added

- Add `@e-burgos/tucu-ui-mcp` as a library dependency for agentic tooling support

### Changed

- Improve publish scripts with `--skip-git` flag support

## [2.2.0] - 2026-05-24

### Changed

- Version bump

## [2.1.0] - 2026-05-24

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

- release @e-burgos/tucu-ui-mcp@0.4.2
- update publish skill and mcp publish script
- release @e-burgos/tucu-ui-mcp@0.4.1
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

## [2.0.11] - 2026-05-22

### Added

- **`ThemeBackground` Component**: New unified background component replacing `MacOSBackground`
  - 10 background variants: `none`, `base`, `sonoma`, `radial`, `aurora`, `depth`, `demo`, `window`, `wave`, `wallpaper`, `mobile`
  - CSS-class-driven variants with CDN-hosted SVG assets for `wave`, `wallpaper`, and `mobile`
  - `getBackgroundUrl()` helper for direct SVG asset URLs
- **`default-backgrounds.css`**: New CSS file with all background variant styles (276 lines)
- **Clean Layout Variants**: Two new layout options for minimal content-only rendering
  - `MacOSSonomaCleanLayout`: Sonoma with only background + content (no sidebar/toolbar)
  - `MacOSTahoeCleanLayout`: Tahoe with only background + content (no sidebar/toolbar)
  - New `LAYOUT_OPTIONS.MACOS_CLEAN` and `LAYOUT_OPTIONS.MACOS_TAHOE_CLEAN` enum values
- **BackgroundPicker**: New unified Settings panel section available across all three themes
  - 11-option grid (None, Base, Sonoma, Radial, Wave, Wallpaper, Mobile, Window, Aurora, Depth, Demo)
  - Replaces previous Tahoe-only `TahoeBackgroundPicker`
- **Settings Drawer — Visual Color Editor**:
  - `ColorSwatchModal`: Full-featured color picker with preset grid, native color input, opacity slider, and mode switcher
  - `ColorDot`: Compact swatch trigger replacing the old Select-based ColorSwitcher
  - Replaces old `Select`-based `ColorSwitcher` with a more compact, visual interface
- **Extended Color Presets**: 12 new preset categories in theme store
  - `successPreset` / `darkSuccessPreset`, `warningPreset` / `darkWarningPreset`
  - `errorPreset` / `darkErrorPreset`, `infoPreset` / `darkInfoPreset`
  - `fgPreset` / `darkFgPreset`, `borderPreset` / `darkBorderPreset`
- **`useThemeColor` expanded**: Now applies status colors, foreground, and border to DOM via `setProperty()`
- **`ThemeWrapper` expanded**: Supports all 24 color palette slots + new `background` prop
- **`BackgroundVariant` type** exported from `use-theme.tsx` (11 options)
- **Backgrounds Documentation**: New `BackgroundsSection` demo page with interactive previews and props table
- **Layout Switcher for Sonoma**: Now shows macOS + Clean options (previously hidden)
- **Layout Switcher for Tahoe**: Expanded to 3 columns (Sidebar, Dock, Clean)
- **ListContainer `closeDelay` prop**: Configurable delay before closing dropdown on mouse leave

### Changed

- **Renamed**: `MacOSBackground` → `ThemeBackground`, `getMacOSBackgroundUrl` → `getBackgroundUrl`
- **`backgroundVariant` store default**: Changed from `'base'` to `'radial'`
- **`restoreDefaultColors`**: Now theme-aware — resets to different defaults per `colorScheme`:
  - `'macos-tahoe'`: Glass Neutral bundle + radial background
  - `'macos'`: Sonoma presets + sonoma background
  - `'default'`: Default presets + no background
- **`applyMacOSTheme`**: Now also sets `backgroundVariant: 'sonoma'`
- **`applyMacOSTahoeTheme`**: Now also sets `backgroundVariant: 'radial'`
- **`applyDefaultTheme`**: Now also sets `backgroundVariant: 'none'`
- **`applyThemeStyle`**: Sets appropriate background variant per theme style
- **Settings Drawer structure**: All themes share `DefaultColorSettings` + `BackgroundPicker` sections
- **`settings-button.tsx`**: Now reads all 24 color slots for theme detection
- **`THEME_STYLE_LAYOUTS`**: Added `MACOS_CLEAN` and `MACOS_TAHOE_CLEAN` to valid layouts
- **`ListContainer` Rewrite**: Replaced CSS-relative positioning with fixed positioning strategy (same as `Select`)
  - Uses `getBoundingClientRect()` for viewport-relative dropdown placement
  - Supports `position`, `align`, drop-up detection, and overflow prevention
  - Hover trigger uses configurable `closeDelay` with timer-based open/close
- **`HorizontalNavMenu`**: Migrated text color classes from `text-gray-600 dark:text-gray-300` → `text-foreground/60`; dropdown gets `z-50` and `border-border`
- **`HorizontalHeader`**: Added `min-w-0` and `overflow-visible` for proper dropdown rendering; border uses `border-border` token
- **Root Layout (`LayoutType`)**: All layout variants wrapped in `<ThemeBackground>` for unified background rendering
- **Demo pages**: Migrated all border classes from `border-gray-200 dark:border-gray-700` → `border-border`
  - Updated: MacOSBackgroundsSection, MacOSColorsSection, MacOSMaterialsSection, MacOSTextStylesSection, TahoeLayoutContentSection, TahoeLayoutSidebarSection, TahoeToolbarSection, BackgroundUtilities, Colors, EffectsUtilities, FiltersUtilities, TablesUtilities, TypographyUtilities, AccessibilityUtilities
- **Input Components**: Migrated border classes to use `border-border` token
  - Updated: Checkbox, FileInput, Input, PinCode, Radio, Select, Switch, Textarea, InputSearcher

### Fixed

- **Horizontal Nav Dropdown Clipping**: Fixed dropdowns not showing on hover in Default theme horizontal layout
  - Root cause: `overflow-hidden` on parent containers clipped absolutely-positioned dropdowns
  - Solution: Changed to `overflow-visible` on nav container and added `min-w-0` for flex children
- **ListContainer Dropdown Clipping**: Fixed dropdown cut off by parent overflow containers
  - Rewrote to use `position: fixed` + `getBoundingClientRect()` (same strategy as Select)
  - Dropdown no longer depends on parent overflow/z-index context
- **ListContainer Initial Render Position**: Fixed dropdown briefly appearing in wrong position before hover
  - When closed, dropdown uses `visibility: hidden` + `pointer-events: none` inline style
- **ListContainer Close Animation**: Fixed strange "fly away" animation when dropdown closes
  - Changed from `transition-all` to `transition-opacity` to prevent position properties from animating
- **Border Color Settings**: Fixed `--color-border` not updating when changing the Border color in the Settings panel
  - `--color-border` now references `--color-semantic-line-primary-subtle` (with `color-mix()` fallback) instead of a hardcoded formula
  - The `useThemeColor` hook correctly updates `--color-semantic-line-primary-subtle` which propagates to `border-border` Tailwind class
- **Sonoma Circular CSS Reference**: Fixed `--macos-separator` ↔ `--color-border` ↔ `--color-semantic-line-primary-subtle` circular dependency
  - Inverted dependency: `--color-semantic-line-primary-subtle` now holds the concrete value, `--macos-separator` derives from it
  - All three themes (Default, Sonoma, Tahoe) use consistent `color-mix()` formulas for borders
- **Restore Theme Border Presets**: Fixed "Restore Theme" button not resetting border colors
  - Added `borderPreset` and `darkBorderPreset` to `buildSonomaPresets()` and `buildTahoePresets()`
  - Default border preset values now use `color-mix(in oklab, var(--color-black) 10%, transparent)` (light) and `color-mix(in oklab, var(--color-white) 8%, transparent)` (dark)
- **InfoCard Key Warning**: Fixed React "Each child in a list should have a unique key prop" warning in footer tags rendering
- **Tahoe section border typo**: Fixed `border-borderrounded-2xl` → `border-border rounded-2xl` in MacOSTahoeSection

### Removed

- **`MacOSBackground`**: Replaced by unified `ThemeBackground` component
- **`getMacOSBackgroundUrl`**: Replaced by `getBackgroundUrl`
- **`TahoeBackgroundPicker`**: Replaced by shared `BackgroundPicker` available in all themes
- **`ColorSwitcher` (old Select-based)**: Replaced by `ColorDot` + `ColorSwatchModal`

## [2.0.10] - 2026-05-22

### Added

- **`ThemeBackground` Component**: New unified background component replacing `MacOSBackground`
  - 10 background variants: `none`, `base`, `sonoma`, `radial`, `aurora`, `depth`, `demo`, `window`, `wave`, `wallpaper`, `mobile`
  - Two positioning modes: `'fixed'` (fullscreen layer + content wrapper) and `'absolute'` (within parent container)
  - 7 CSS-only gradients (no image download) + 3 SVG asset variants from CDN
  - Automatic dark/light mode adaptation via CSS classes (`tucu-bg-base`, `tucu-bg-radial`, etc.)
  - Animated aurora variant with `prefers-reduced-motion` support
  - `getBackgroundUrl()` helper for direct SVG asset URLs
- **`default-backgrounds.css`**: New CSS file with all background variant styles (276 lines)
- **Clean Layout Variants**: Two new layout options for minimal content-only rendering
  - `MacOSSonomaCleanLayout`: Sonoma with only background + content (no sidebar/toolbar)
  - `MacOSTahoeCleanLayout`: Tahoe with only background + content (no sidebar/dock)
  - New `LAYOUT_OPTIONS.MACOS_CLEAN` and `LAYOUT_OPTIONS.MACOS_TAHOE_CLEAN` enum values
- **BackgroundPicker**: New unified Settings panel section available across all three themes
  - 11-option grid (None, Base, Sonoma, Radial, Wave, Wallpaper, Mobile, Window, Aurora, Depth, Demo)
  - Replaces previous Tahoe-only `TahoeBackgroundPicker`
- **Settings Drawer — Visual Color Editor**:
  - `ColorSwatchModal`: Full-featured color picker with preset grid, native color input, opacity slider, and mode switcher
  - `DefaultColorSettings`: Grouped dot-based color editor (Brand, Surfaces, Text, Status) with light/dark awareness
  - Replaces old `Select`-based `ColorSwitcher` with a more compact, visual interface
- **Extended Color Presets**: 12 new preset categories in theme store
  - `successPreset` / `darkSuccessPreset`, `warningPreset` / `darkWarningPreset`
  - `errorPreset` / `darkErrorPreset`, `infoPreset` / `darkInfoPreset`
  - `fgPreset` / `darkFgPreset`, `borderPreset` / `darkBorderPreset`
- **`useThemeColor` expanded**: Now applies status colors, foreground, and border to DOM via `setProperty()`
- **`ThemeWrapper` expanded**: Supports all 24 color palette slots + new `background` prop
- **`BackgroundVariant` type** exported from `use-theme.tsx` (11 options)
- **Backgrounds Documentation**: New `BackgroundsSection` demo page with interactive previews and props table
- **Layout Switcher for Sonoma**: Now shows macOS + Clean options (previously hidden)
- **Layout Switcher for Tahoe**: Expanded to 3 columns (Sidebar, Dock, Clean)

### Changed

- **Renamed**: `MacOSBackground` → `ThemeBackground`, `getMacOSBackgroundUrl` → `getBackgroundUrl`
- **`backgroundVariant` store default**: Changed from `'base'` to `'radial'`
- **`restoreDefaultColors`**: Now theme-aware — resets to different defaults per `colorScheme`:
  - `'macos-tahoe'`: Glass Neutral bundle + radial background
  - `'macos'`: Blue Sonoma bundle + sonoma background
  - `'default'`: Default presets + no background
- **`applyMacOSTheme`**: Now also sets `backgroundVariant: 'sonoma'`
- **`applyMacOSTahoeTheme`**: Now also sets `backgroundVariant: 'radial'`
- **`applyDefaultTheme`**: Now also sets `backgroundVariant: 'none'`
- **`applyThemeStyle`**: Sets appropriate background variant per theme style
- **Settings Drawer structure**: All themes share `DefaultColorSettings` + `BackgroundPicker` sections
- **`settings-button.tsx`**: Now reads all 24 color slots for theme detection
- **`THEME_STYLE_LAYOUTS`**: Added `MACOS_CLEAN` and `MACOS_TAHOE_CLEAN` to valid layouts
- **Demo pages**: Migrated all border classes from `border-gray-200 dark:border-gray-700` → `border-border`
  - Updated: MacOSBackgroundsSection, MacOSColorsSection, MacOSMaterialsSection, MacOSTextStylesSection, TahoeLayoutContentSection, TahoeLayoutSidebarSection, TahoeToolbarSection, BackgroundUtilities, Colors, EffectsUtilities, FiltersUtilities, TablesUtilities, TypographyUtilities, AccessibilityUtilities

### Fixed

- **Border Color Settings**: Fixed `--color-border` not updating when changing the Border color in the Settings panel
  - `--color-border` now references `--color-semantic-line-primary-subtle` (with `color-mix()` fallback) instead of a hardcoded formula
  - The `useThemeColor` hook correctly updates `--color-semantic-line-primary-subtle` which propagates to `border-border` Tailwind class
- **Sonoma Circular CSS Reference**: Fixed `--macos-separator` ↔ `--color-border` ↔ `--color-semantic-line-primary-subtle` circular dependency
  - Inverted dependency: `--color-semantic-line-primary-subtle` now holds the concrete value, `--macos-separator` derives from it
  - All three themes (Default, Sonoma, Tahoe) use consistent `color-mix()` formulas for borders
- **Restore Theme Border Presets**: Fixed "Restore Theme" button not resetting border colors
  - Added `borderPreset` and `darkBorderPreset` to `buildSonomaPresets()` and `buildTahoePresets()`
  - Default border preset values now use `color-mix(in oklab, var(--color-black) 10%, transparent)` (light) and `color-mix(in oklab, var(--color-white) 8%, transparent)` (dark)
- **InfoCard Key Warning**: Fixed React "Each child in a list should have a unique key prop" warning in footer tags rendering
- **Tahoe section border typo**: Fixed `border-borderrounded-2xl` → `border-border rounded-2xl` in MacOSTahoeSection

### Removed

- **`MacOSBackground`**: Replaced by unified `ThemeBackground` component
- **`getMacOSBackgroundUrl`**: Replaced by `getBackgroundUrl`
- **`TahoeBackgroundPicker`**: Replaced by shared `BackgroundPicker` available in all themes
- **`ColorSwitcher` (old Select-based)**: Replaced by `ColorDot` + `ColorSwatchModal`

## [2.0.9] - 2026-05-19

### Added

- **macOS Tahoe Design System**: Complete macOS Tahoe (macOS 26) design language with Liquid Glass aesthetics
  - **11 new Tahoe components**: `WindowTahoe`, `DockTahoe`, `CommandPaletteTahoe`, `DialogTahoe`, `PopoverTahoe`, `SearchBarTahoe`, `SegmentedControlTahoe`, `ProgressBarTahoe`, `NotificationBannerTahoe`, `WidgetTahoe`, `index.ts` barrel export
  - **Tahoe CSS module**: 16 new CSS files (`macos-foundations.css`, `macos-buttons.css`, `macos-inputs.css`, `macos-tables.css`, `macos-typography.css`, `macos-layouts.css`, `macos-sidebar.css`, `macos-toolbar.css`, `macos-window.css`, `macos-cards.css`, `macos-dialogs.css`, `macos-feedback.css`, `macos-navigation.css`, `macos-menus.css`, `macos-liquid-glass.css`, `macos-misc.css`)
  - **Tahoe Accent Bundles**: 9 accent color presets (Glass, Blue, Purple, Pink, Red, Orange, Yellow, Green, Graphite) matching macOS System Preferences
  - `TahoeAccentBundle` interface and `TAHOE_ACCENT_BUNDLES` constant for light/dark primary and accent colors
  - `buildTahoePresets` utility to generate full theme presets from accent bundles
- **macOS Tahoe Layouts**: Two new layout options
  - `MacOSTahoeLayout`: Full desktop layout with sidebar, toolbar, and content area
  - `MacOSTahoeDockLayout`: Dock-based layout with floating app dock and content
  - New `LAYOUT_OPTIONS.MACOS_TAHOE_DOCK` enum value
  - Layout utilities module (`utils.ts`) for shared macOS layout helpers
- **macOS Sonoma Layout Extraction**: Separated Sonoma layout into its own module
  - `MacOSSonomaLayout`: Extracted from monolithic `macos-layout/index.tsx`
  - `SONOMA_ACCENT_BUNDLES` and `buildSonomaPresets` for Sonoma-specific accent colors
- **macOS Common Components**: New shared macOS components
  - `Background`: Dynamic gradient/mesh background component for macOS layouts
  - `CommandPalette`: Spotlight-style command palette with keyboard navigation
- **Sonoma CSS Module**: Reorganized into dedicated `sonoma/` subdirectory with 21 CSS files
  - Added `macos-auth.css`, `macos-backgrounds.css`, `macos-content.css`, `macos-liquid-glass.css`, `macos-menus.css`, `macos-selection.css`, `macos-sidebar.css`, `macos-toolbar.css`, `macos-window.css`
- **Theme System Enhancements**:
  - New `THEME_VARIANT` value: `'macos-tahoe'`
  - `ThemeStyleConfig` interface and `THEME_STYLE_LAYOUTS` mapping (theme style → valid layouts + default layout)
  - `applyMacOSTahoeTheme()` action in `useTheme` Zustand store
  - `applyThemeStyle(themeStyle)` generic action to switch between any theme variant
- **BasicTable Enhancements**:
  - `resizable` prop: Drag-to-resize column handles with min-width constraints
  - `width` and `minWidth` properties in `TableColumn` interface
  - Sticky header with `thead sticky top-0 z-10`
  - Split container into clip wrapper + scroll wrapper for proper overflow handling
- **CSS Architecture Refactor**:
  - New `base.css`: Extracted base styles from `globals.css` (537 lines)
  - New `utilities.css`: Custom utility classes (101 lines)
  - New `third-party.css`: Third-party component overrides (35 lines)
  - Improved `scrollbar.css` with theme-aware styling
- **Variable Fonts**: Added Inter and JetBrains Mono as self-hosted variable font files (`.woff2`)
  - Includes italic variants for both families
  - License files included (SIL Open Font License)
- **`data-tucu` Attributes**: Added semantic data attributes to UI components for CSS targeting
  - Auth forms: `data-tucu="auth-form"`, `data-tucu="auth-form-panel"`
  - Inputs: `data-tucu="input"`, `data-tucu="textarea"`, `data-tucu="select"`, `data-tucu="checkbox"`, `data-tucu="radio"`, `data-tucu="switch-control"`, `data-tucu="pin-code-input"`, `data-tucu="file-input-dropzone"`
  - Cards: `data-tucu="card-container"`, `data-tucu="card-title"`
  - Layout: `data-tucu="sidebar-item"`, `data-tucu="menu-item"`, `data-tucu="command-palette-item"`
- **Sidebar Position Prop**: New `position` prop (`'left' | 'right'`) in `Sidebar` and `SidebarMenu` components
- **Settings Drawer**: Added macOS Tahoe theme section with accent bundle selector and layout switcher
- **Demo Documentation**: New Tahoe showcase pages with dedicated sections for all Tahoe components
  - `TahoeDockSection`, `TahoeWindowSection`, `TahoeCommandPaletteSection`, `TahoeDialogSection`, `TahoePopoverSection`, `TahoeSearchBarSection`, `TahoeSegmentedControlSection`, `TahoeProgressBarSection`, `TahoeNotificationBannerSection`, `TahoeWidgetSection`

### Changed

- **macOS Layout Architecture**: Refactored monolithic `macos-layout/index.tsx` (~548 lines) into three focused modules
  - `macos-sonoma-layout.tsx` (330 lines): Sonoma-specific layout
  - `macos-tahoe-layout.tsx` (372 lines): Tahoe desktop layout
  - `macos-tahoe-dock-layout.tsx` (143 lines): Tahoe dock layout
  - `index.tsx` now acts as router selecting the correct sub-layout based on current `layout` state
- **CSS Organization**: Reorganized macOS CSS from flat files into `sonoma/` and `tahoe/` subdirectories
  - Removed legacy flat macOS CSS files (`macos-buttons.css`, `macos-fonts.css`, `macos-foundations.css`, `macos-layouts.css`, `macos-typography.css`)
  - Each variant now has its own complete CSS module with `index.css` barrel
- **`globals.css`**: Major refactoring — extracted 900+ lines into `base.css`, `utilities.css`, and `third-party.css`
- **Theme Config**: Expanded `LAYOUT_OPTIONS` enum with `MACOS_TAHOE_DOCK` value
- **Theme Store**: `applyMacOSTheme` now sets `layout: LAYOUT_OPTIONS.MACOS` (previously set `MACOS_TAHOE`)
- **Sidebar & SidebarMenu**: Theme-aware rendering with dedicated Tahoe variant (rounded Liquid Glass panels)
- **Drawer & Modal**: Added `data-tucu` attributes and Tahoe-aware styling
- **Auth Components**: Added `data-tucu` semantic attributes for macOS CSS targeting
- **Settings Drawer**: Expanded with theme style switcher (Default/macOS/Tahoe), accent color picker, and layout selector per theme variant (~307 lines added)
- **BasicTable**: Improved default theme styles (bg-gray-100 header, font-semibold, proper borders), uses `ring-1` instead of `border` to fix corner artifacts
- **macOS Table Styles**: Use `box-shadow inset` for table border (no corner bleed), overflow hidden on wrapper for proper clipping, resize handle accent color styles

### Removed

- **Unused Image Assets**: Removed 70+ legacy image files from the library
  - Avatar images, logo variants, blockchain icons, portfolio SVGs, collection samples, wallet icons
  - Reduces bundle size significantly by removing unused assets
- **Legacy macOS CSS Files**: Removed flat `macos-buttons.css`, `macos-fonts.css`, `macos-foundations.css`, `macos-layouts.css`, `macos-typography.css` (replaced by `sonoma/` and `tahoe/` modules)

### Fixed

- **BasicTable Border Artifacts**: Fixed corner radius bleed by using `ring-1` instead of `border` with proper clip wrapper separation
- **macOS Table Borders**: Fixed corner bleed in macOS themes using inset box-shadow
- **Input Focus Rings**: Removed default focus outlines from all inputs globally via `data-tucu` CSS selectors
- **Dropdown/Popover Backgrounds**: Fixed background transparency issues with material design tokens
- **ListItem Double Hover**: Fixed duplicate hover background state in list items
- **Sidebar menu close**: Improved close button behavior for Tahoe variant drawers

### Documentation

- **macOS Tahoe Showcase**: New documentation pages with dedicated sections for all 11 Tahoe components
- **macOS Sonoma Split**: Separated Sonoma demos from Tahoe demos into distinct showcase pages
- **SVG Assets**: Replaced zip documentation assets with extracted SVG files for Dock and Menu Bar illustrations

## [2.0.8] - 2026-05-07

### Changed

- **Tailwind CSS v4 Compatibility**: Fixed `@theme` namespace collision that broke default Tailwind utilities when importing library styles
  - **Breakpoints**: Removed all 11 custom `--breakpoint-*` definitions from `@theme` to preserve Tailwind defaults
    - Replaced `xs:` with `min-[500px]:` and `3xl:` with `min-[1780px]:` across 26 component/theme/demo files
  - **Spacing**: Replaced 21 explicit `--spacing-0` through `--spacing-20` values with single `--spacing: 0.25rem` dynamic multiplier
  - **Border Radius**: Removed 11 custom `--radius-*` definitions from `@theme`; replaced with arbitrary values (`rounded-[4px]`, etc.)
  - Library styles are now import-order-independent — `@import 'tailwindcss'` and `@import '@e-burgos/tucu-ui/styles'` work in any order
- **Gray Color Palette**: Aligned tucu-ui gray spectrum with Tailwind v4 default gray palette
  - Updated 13 light mode primitives (`--color-tucu-ui-gray-0` through `--color-tucu-ui-gray-100`) to match Tailwind v4 oklch-derived hex values
  - Updated 13 dark mode primitives (`--color-tucu-ui-dark-gray-0` through `--color-tucu-ui-dark-gray-100`) as symmetric reverse
  - Updated hardcoded hex values in `themes/config/index.ts` (PRESET_COLORS enum)
  - Updated hardcoded hex values in `use-chart-theme.ts` (chart grid, text, background, border, tooltip colors)
  - Updated 4 demo documentation files with new color references
  - Key changes: `gray-800` from `#32353d` → `#1e2939`, `gray-600` from `#5b616e` → `#4a5565`, `gray-50` from `#717886` → `#6a7282`
- **TableOfContents Component**: Improved close button sizing and interaction
  - Changed from `size="tiny"` to `size="mini"` with proportional icon (`w-3.5 h-3.5`)
  - Added hover state (`hover:bg-gray-100 dark:hover:bg-gray-800`) for visual feedback
  - Applied to both mobile drawer and desktop sidebar instances

### Fixed

- **Tailwind CSS v4 Import Order**: Fixed issue where `@import '@e-burgos/tucu-ui/styles'` before `@import 'tailwindcss'` would override all default breakpoints, spacing, and border-radius values
  - Root cause: In Tailwind CSS v4, defining ANY value in a `@theme` namespace replaces ALL defaults for that namespace
  - Solution: Removed conflicting definitions and use arbitrary values for custom breakpoints/radius

## [2.0.4] - 2026-05-06

### Added

- **Charts System**: Complete chart module built on Recharts 3.8.1 with 6 chart components
  - `BarChart`: Vertical/horizontal bar charts with stacked mode, configurable bar radius and gap
  - `LineChart`: Line charts with curved/straight lines, dot markers, configurable stroke width
  - `AreaChart`: Area charts with gradient fill, stacked mode, curved/flat options
  - `PieChart`: Pie/donut charts with labels, inner content support, and customizable colors
  - `RadarChart`: Radar/spider charts for multi-variable comparisons with configurable fill opacity
  - `ComposedChart`: Mixed chart combining bar, line, and area series in a single visualization
  - Shared infrastructure: `ChartContainer`, `ChartTooltip`, `ChartEmptyState`, `useChartTheme` hook
  - Full dark mode support with automatic theme-aware color palettes
  - TypeScript interfaces: `ChartSeries`, `ComposedChartSeries`, `ChartDataItem`
- **Card Component**: New flexible card component with title, description, icon, header, footer, and actions slots
- **InfoCard Component**: Multi-column info card with grouped key-value data, accent colors, and tooltip support
- **KeyValueRow Component**: Compact label-value display with mono and accent styling options
- **Pagination Component**: Page navigation with configurable window size and chevron controls
- **Stepper Component**: Step progress indicator with icons, labels, and step change callbacks
- **TabModal Component**: Tabbed modal dialog with sidebar navigation, mobile-responsive dropdown, and portal rendering
- **Charts Documentation Page**: Full interactive demo with 6 chart sections including PropPlayground and AutoPropsTable
- **New Demo Sections**: CardSection, InfoCardSection, KeyValueRowSection, PaginationSection, StepperSection, TabModalSection

### Changed

- **Tab Component**: Complete rewrite without `@headlessui/react`
  - Removed dependency on HeadlessUI `TabGroup`, `TabList`, `TabPanel`, `TabPanels`
  - Implemented custom tab system using React context, `useId`, and keyboard navigation
  - Added ARIA roles (`tablist`, `tab`, `tabpanel`) with proper `aria-selected` and `aria-controls`
  - Full keyboard navigation (Arrow Left/Right, Home, End)
  - Maintained Framer Motion `LayoutGroup` animations
  - Portal rendering for mobile dropdown
- **TabSelect Component**: Complete rewrite without `@headlessui/react`
  - Removed HeadlessUI dependency
  - Implemented portal-based dropdown with dynamic positioning
  - Added keyboard navigation (Arrow Up/Down, Enter, Escape)
  - Added close animation state management
  - Improved highlight tracking and ARIA attributes
- **ToggleBar Component**: Rewritten without `@headlessui/react` Switch
  - Replaced HeadlessUI `Switch` with native `<button role="switch">` element
  - Added `aria-checked` attribute and proper focus-visible ring
  - Maintained same visual appearance and transitions
- **InputSearcher Component**: Complete rewrite without `@headlessui/react`
  - Removed HeadlessUI `Transition` component
  - Implemented portal-based dropdown with `createPortal`
  - Added full keyboard navigation and proper TypeScript interface
  - Enhanced filtering with `useMemo` and memoized callbacks
- **CoinListBox Component**: Complete rewrite without `@headlessui/react`
  - Removed HeadlessUI `Listbox` and `Transition` components
  - Implemented custom listbox with `createPortal` for dropdown
  - Added keyboard navigation and ARIA compliance
- **CollectionSelectList Component**: Refactored with new search/filter UI
  - Replaced custom search icon with Lucide `Search` and `X` icons
  - Integrated `Scrollbar` component for list scrolling
- **Select Component**: Enhanced with search and clear icons from `lucide-react`
- **Scrollbar Component**: Improved overflow handling
  - Added `max-h-[inherit]` for proper nested height inheritance
  - Simplified overflow management with inline style
  - Improved timeout cleanup with null checks
- **ScrollToTop Component**: Enhanced with new props
  - New `behavior` prop (`'smooth' | 'instant'`) for scroll animation control
  - Improved position prop documentation (CSS values instead of Tailwind classes)
  - Better internal memoization with `useCallback` and `useRef`
- **Image Component**: Improved loading and error handling
  - Added cached image detection using `requestAnimationFrame` + `naturalWidth` check
  - Added fallback loop prevention (won't retry if fallback also fails)
  - Better dimension normalization for numeric strings
- **BasicTable Component**: Minor styling improvements
- **HorizontalNavMenu**: Layout adjustments
- **SettingsDrawer**: Styling improvements (~116 lines changed)
- **globals.css**: Expanded color token system with new color scale mappings
- **Props Metadata**: Regenerated to include all new components (charts, cards, common utilities)
- **Recharts**: Upgraded from `3.0.0` to `3.8.1`
- **React Types**: Upgraded `@types/react` to `^19.2.14` and `@types/react-dom` to `^19.2.3`

### Removed

- **`@headlessui/react` Dependency**: Completely removed from the library
  - All components previously depending on HeadlessUI have been rewritten with native React
  - Affected components: Tab, TabSelect, ToggleBar, InputSearcher, CoinListBox
  - Reduces bundle size and eliminates external UI dependency
  - All functionality maintained with custom implementations

### Fixed

- **Charts TooltipContentProps**: Fixed TypeScript error with Recharts 3.x by wrapping with `Partial<>`
- **Charts Focus Ring**: Removed unwanted focus outlines on chart interactions
  - Disabled `accessibilityLayer` on chart containers
  - Applied `tabIndex={-1}` and `outline: none` styles
  - Added CSS `ring-0` and `[&_*]:outline-none` to `ChartContainer`
- **Scrollbar Native**: Removed unused scrollbar-native component (8 lines)
- **Image Component**: Fixed infinite fallback loop when both src and fallback fail
- **PropPlayground**: Minor adjustments for chart component integration

### Documentation

- **Charts Components Page**: New full documentation page with 6 chart sections
  - Each section includes multiple demo cards with different configurations
  - CodeBlock usage examples for each chart type
  - PropPlayground for interactive prop manipulation
  - AutoPropsTable for auto-generated API reference
- **New UI Component Sections**: Card, InfoCard, KeyValueRow, Pagination, Stepper, TabModal
- **Updated Props Registry**: All new components registered with complete prop metadata

## [2.0.3] - 2026-02-25

### Added

- **Tooltip Component**: New reusable `Tooltip` component exported from `common/index.ts`
  - Supports `TooltipPlacement` and `TooltipColor` types
  - Natively integrated in `Button` and `Typography` components
- **Button Tooltip Integration**: Enhanced `Button` component with built-in tooltip support
  - `tooltip` prop now accepts `React.ReactNode` (previously `string`)
  - New props: `tooltipPlacement`, `tooltipColor`, `tooltipArrow`
  - Replaced manual hover state tooltip with `Tooltip` component
- **Typography Tooltip Integration**: Added native tooltip support to `Typography` component
  - New props: `tooltip`, `tooltipPlacement`, `tooltipColor`, `tooltipArrow`
  - Wraps element in `Tooltip` component when tooltip prop is provided
- **Nested Routes Support**: New `enableNestedRoutes` prop in `StandaloneAppRoutesMenuItem`
  - When `true`, appends `/*` to the route path for internal sub-route support
- **TableOfContents Navigation Mode**: New props in `TableOfContents` component
  - `navigationMode` prop (`'anchor' | 'route'`) for route-based navigation
  - `activeSectionId` prop for active category auto-expansion
- **Vitest**: Migrated testing framework from Jest to Vitest (`@nx/vitest`)
- **Props Generation Script**: New `generate-props` script using `react-docgen-typescript`

### Changed

- **useTheme Hook**: Major refactoring of the Zustand store
  - Introduced `defaultPresets` and `defaultState` as single source of truth
  - Created generic `Setters<T>` type for auto-generated setter types
  - New `IThemeState` interface (values only) separated from `ITheme` (state + setters + actions)
  - `createSetters()` function dynamically generates ~19 setters (eliminates ~60 lines of boilerplate)
  - `restoreDefaultColors` uses `defaultPresets` instead of duplicating values
  - `partialize` now filters functions generically instead of listing each key manually
- **ThemeWrapper Component**: Major refactoring (~255→70 lines of logic)
  - Introduced `PALETTE_MAP` and `resolveColor()` helper to eliminate 12 repetitive if/else blocks
  - Theme initialization with a single `useTheme.setState()` instead of multiple callbacks
  - Custom palette colors applied in a single `setState` batch instead of 12 individual setter calls
  - Dark/light mode toggle with `classList.toggle()` instead of `remove()`+`add()`
  - Menu items memoized with `useMemo`
- **SettingsDrawer Component**: Major refactoring
  - New `COLOR_CONFIG` record as single source of truth for 12 color types
  - `ColorSwitcher` simplified: uses dynamic Zustand selectors instead of destructuring entire store
  - ColorSwitchers rendered with `.map()` instead of 12 hardcoded instances
  - Migrated arbitrary CSS values (`[70px]`, `[12px]`, `[32px]`) to standard Tailwind classes
- **Select Component**: Refactored controlled state synchronization
  - Immediate state initialization from `value` prop (avoids React "uncontrolled to controlled" warning)
  - Removed `setTimeout(100ms)` hack for state sync
  - Extracted `resolveOption()` helper
- **RadioGroup Component**: Removed `setTimeout(100ms)` in controlled `value` synchronization
  - `setSelectedValue` is now called directly in `useEffect`
- **FormField Component**: Added `field.value` normalization
  - Checkboxes/radios normalized to `!!field.value`
  - Other fields normalized to `field.value ?? ''`
  - Select `value` normalized with `?? ''`
- **Nx & Toolchain**: Upgraded from Nx 21.6.3 → 22.5.2
  - Updated `@swc/core`, `@swc/cli`, `@swc/helpers`, `@swc-node/register`
  - Added `"type": "module"` to root `package.json`
- **tsconfig.lib.json**: Include pattern changed from specific path to generic glob `src/**/*.tsx?raw`

### Removed

- **Storybook**: Completely removed Storybook and all related files
  - Removed `.storybook/` configuration directory
  - Removed all 76 story files (~15,297 lines)
  - Removed `StoryContainer`, internal pages (Introduction, Accessibility), and `useDummy` hook
  - Demo app now serves as the interactive documentation
- **Storybook Dependencies**: Removed `storybook`, `@storybook/addon-docs`, `@storybook/builder-vite`, `@storybook/react-vite`, `@chromatic-com/storybook`, `@chromatic-com/turbosnap-helper`, `eslint-plugin-storybook`, `remark-gfm`
- **Jest Dependencies**: Removed `jest`, `jest-environment-jsdom`, `jest-util`, `ts-jest`, `babel-jest`, `@types/jest`, `@nx/jest`
- **Storybook Scripts**: Removed `storybook`, `build-storybook`, `publish-storybook`, `serve-storybook`, `chromatic`, `storybook-doctor` scripts

### Fixed

- **Select Component**: Fixed initial render without visible selection when used with `react-hook-form`
  - State now initializes immediately from `value` prop instead of delayed `setTimeout`
- **RadioGroup Component**: Fixed state sync race conditions by removing `setTimeout` hack
- **FormField Component**: Fixed React "uncontrolled to controlled" warnings
  - Normalized `undefined` values to `''` or `false` depending on input type
- **FileInput Component**: Added `displayName = 'FileInput'` for better React DevTools debugging
- **CoinListBox Component**: Added `displayName = 'CoinListBox'` for better React DevTools debugging

### Documentation

- **Demo App Refactoring**: Major refactoring of 76+ documentation section files
  - Cleaner, more consistent patterns across all component documentation
  - New exports in `demo/components/index.ts` and `demo/index.ts`
  - Updated all UI component, input, blockchain, design system, features, and form system sections

## [2.0.2] - 2026-01-22

### Changed

- **Horizontal Navigation Menu**: Improved responsive text sizing
  - Menu item text now dynamically adjusts based on screen size
  - Text sizes: `11px` (mobile) → `12px` (sm) → `13px` (md) → `14px` (lg+)
  - Better space utilization on smaller screens while maintaining readability
  - Applied to both dropdown and non-dropdown menu items

## [2.0.1] - 2026-01-17

### Changed

- **Drawer Component**: Complete rewrite without `@headlessui/react` dependency
  - Removed dependency on `@headlessui/react` Dialog, DialogPanel, Transition, and TransitionChild components
  - Implemented custom drawer container using React hooks (`useState`, `useEffect`)
  - Added portal rendering using `createPortal` to render directly in `document.body`
  - Improved z-index layering: backdrop (z-50) and drawer (z-51) for proper stacking
  - Enhanced mobile event handling and touch interactions
  - Maintained all existing functionality: backdrop click, escape key, body scroll lock, animations
  - Better control over event propagation and mobile compatibility
- **Modal Component**: Complete rewrite without `@headlessui/react` dependency
  - Removed dependency on `@headlessui/react` Dialog, DialogPanel, DialogTitle, and TransitionChild components
  - Implemented custom modal using React hooks (`useState`, `useEffect`, `useRef`, `useCallback`)
  - Added portal rendering using `createPortal` to render directly in `document.body`
  - Improved z-index layering: backdrop (z-50) and modal content (z-51) for proper stacking
  - Enhanced focus management: stores previous focus and restores on close
  - Maintained all existing functionality: backdrop click, escape key, body scroll lock, animations, ARIA attributes
  - Better control over event propagation and accessibility features
- **Backdrop Styling**: Updated backdrop appearance for both Drawer and Modal
  - Changed from `bg-gray-700/90 backdrop-blur-sm` to `bg-gray-700/10 backdrop-blur-xs` for lighter, more subtle backdrop
  - Improved visual consistency across dialog components

### Fixed

- **Drawer Component**: Fixed backdrop covering drawer content
  - Resolved z-index stacking issues by using portals and explicit z-index values
  - Backdrop now correctly covers only the background, not the drawer itself
  - Improved mobile touch event handling
- **Modal Component**: Fixed potential event blocking issues
  - Improved event handling with better pointer-events management
  - Enhanced mobile compatibility

## [2.0.0] - 2026-01-15

### Added

- **Advanced Routing System**: Complete routing architecture with two patterns
  - **Standalone App Pattern** (default): Automatic route generation from `menuItems`
    - Simple configuration with menu-driven navigation
    - Perfect for single-page applications
    - Optional `customRoutes` for advanced routing needs
    - Type-safe with `StandaloneAppRoutesMenuItem[]` interface
  - **Micro Frontends (MFE) Pattern**: Explicit route configuration
    - Route protection with `isPublic` and `isAuthenticated` props
    - Base path support for micro-frontend integration
    - Type-safe with `IAppRouteConfig[]` interface
    - `ShellWrapper` component for MFE integration
  - TypeScript discriminated unions ensure correct prop usage for each pattern
  - Comprehensive documentation with examples for both patterns
- **Enhanced Theming System**: Major improvements to color architecture
  - Expanded from 26+ to **34+ color presets**
  - **12-layer color architecture**: primary, dark primary, secondary, dark secondary, accent, dark accent, muted, dark muted, and background variations
  - New modern color presets: Mint, Lavender, Violet, Chocolate, Tan, Beige
  - Enhanced color system with CSS variables for all layers
  - Improved theme persistence and restoration
- **Standalone Application Examples**: Complete standalone app example
  - Full integration guide documentation
  - Architecture documentation
  - Development guide
  - Example application with all features
- **Micro Frontends Examples**: Complete MFE example
  - Full integration guide documentation
  - Architecture documentation
  - Development guide
  - Example applications (authentication, dashboard, landing)
- **Documentation Pattern System**: Comprehensive documentation standards
  - New `.cursor/rules/documentation-pattern-rules.mdc` for AI-assisted linting
  - Updated `documentation-pattern-guide.md` with design rules
  - Standardized iconography with colored gradients
  - Container background guidelines (`bg-light-dark`, semantic classes)
  - Text highlighting with borders instead of backgrounds
  - `BasicTable` component requirement for all tables
  - Alert component text color guidelines
- **Documentation Improvements**: Major updates across all documentation pages
  - Updated routing system documentation with Standalone and MFE sections
  - Refactored `RoutingSystem.tsx` with three distinct sections:
    - Micro Frontends (MFE) Support
    - Standalone App
    - Architectural Patterns: Standalone vs MFE
  - Updated all component documentation pages to follow new design patterns
  - Updated form system documentation pages
  - Updated features documentation pages
  - Updated tailwind utilities documentation pages
  - Consistent use of `BasicTable` component throughout
  - Standardized iconography and container backgrounds
- **BasicTable Component**: Enhanced table component for documentation
  - Reusable component for displaying tabular data
  - Consistent styling and responsiveness
  - Dark mode support
  - Used throughout documentation for props tables and API references
- **Icon System Enhancements**: Complete icon system documentation
  - 5000+ Lucide React icons fully integrated
  - 97+ custom-designed icons
  - Comprehensive icon system documentation
  - Icon sizing guide
  - Custom icons guide
  - Usage examples and best practices
- **Accessibility Improvements**: Enhanced accessibility documentation
  - WCAG 2.1 AA compliance documentation
  - Component accessibility status tracking
  - Keyboard navigation guides
  - Testing guidelines
  - Implementation examples
- **Hooks Utilities Documentation**: Comprehensive hooks documentation
  - Complete hook categories documentation
  - Live demonstrations
  - Best practices guide
  - Hook features overview

### Changed

- **ThemeProvider Component**: Major architectural improvements
  - Split into two providers: `StandaloneAppThemeProvider` and `MfeAppThemeProvider`
  - TypeScript discriminated unions for type safety
  - Conditional prop requirements based on `architecturalPatterns`
  - Enhanced prop validation and IntelliSense support
  - Removed deprecated `architecturalPatterns="single"` (now `"standalone"`)
- **Color System**: Expanded and improved
  - Increased from 26+ to 34+ color presets
  - Implemented 12-layer color architecture
  - Enhanced CSS variable system
  - Improved color mixing and theming
- **Documentation Structure**: Comprehensive refactoring
  - All documentation pages updated to follow new design patterns
  - Consistent use of semantic background classes (`bg-light-dark`, `bg-light dark:bg-dark`)
  - Standardized iconography with colored gradients (`bg-linear-to-br` with `shadow-lg`)
  - Unified text highlighting approach (borders instead of backgrounds for inline code)
  - Replaced HTML tables with `BasicTable` component
  - Updated 100+ documentation files across components, features, form-system, and tailwind sections
  - Consistent spacing, typography, and component usage patterns
- **README Files**: Major updates
  - Updated main README.md with v2.0.0 features
  - Updated README-es.md (Spanish) with v2.0.0 features
  - Added comprehensive examples for both architectural patterns
  - Updated props reference tables
  - Enhanced quick start guides

### Fixed

- **Type Safety**: Improved TypeScript type checking
  - Discriminated unions prevent mixing Standalone and MFE props
  - Compile-time errors for incorrect pattern usage
  - Enhanced IntelliSense support
- **Documentation Consistency**: Standardized across all pages
  - Fixed inconsistent background classes
  - Fixed iconography styling
  - Fixed text highlighting approaches
  - Replaced all HTML tables with `BasicTable`

### Documentation

- **New Documentation Pages**:
  - Standalone application integration guide
  - Standalone application architecture documentation
  - Standalone application development guide
  - Micro Frontends integration guide (updated)
  - Routing system comprehensive documentation
- **Updated Documentation Pages**:
  - Introduction page with v2.0.0 features
  - Routing system with three distinct sections
  - All component documentation pages
  - All form system documentation pages
  - All features documentation pages
  - All tailwind utilities documentation pages
- **Documentation Standards**:
  - Created `.cursor/rules/documentation-pattern-rules.mdc`
  - Updated `documentation-pattern-guide.md`
  - Established design pattern guidelines
  - Standardized component usage patterns

### Migration from 1.x to 2.0.0

- **No Breaking Changes for Standalone Apps**: If you're using `ThemeProvider` with `menuItems`, no changes are required - Standalone is now the default pattern
- **MFE Migration**: If migrating to MFE pattern, set `architecturalPatterns="mfe"` and provide required props (`basePath`, `appRoutesConfig`)
- **Deprecated**: `architecturalPatterns="single"` has been removed - use `"standalone"` or omit it (default)
- **TypeScript**: Enhanced type safety will catch incorrect prop usage at compile time
- **Color Presets**: Expanded from 26+ to 34+ presets - all existing presets remain compatible
- **Documentation**: All documentation has been updated - refer to new examples for best practices

## [1.2.0] - 2025-11-11

### Added

- **Carousel Components**: Complete carousel system with multiple variants
  - `CarouselComponent`: Main carousel component with Swiper integration
  - `CarouselCards`: Carousel variant for displaying cards
  - `CarouselImage`: Carousel variant for displaying images
  - Comprehensive README documentation (279 lines)
  - Full Storybook stories for all carousel variants
- **Input Component**: Major enhancements and new features
  - Improved date picker functionality
  - Enhanced password visibility toggle
  - Better validation and error handling
  - Expanded Storybook stories with more examples
- **InputSearcher Component**: Significant refactoring and improvements
  - Enhanced filtering and search capabilities
  - Improved state management
  - Better user experience with error handling
  - New comprehensive Storybook stories (232 lines)
- **CodeBlock Component**: Improved syntax highlighting and display
  - Better Prism.js integration
  - Enhanced code formatting

### Changed

- **Input Component**: Major refactoring (344 lines changed)
  - Improved internal structure and organization
  - Enhanced prop handling and validation
  - Better TypeScript typing
- **InputSearcher Component**: Complete refactoring (331 lines changed)
  - Improved internal state management
  - Better filtering algorithm
  - Enhanced dropdown behavior
- **Radio Component**: Enhanced implementation (108 lines changed)
  - Improved styling and behavior
  - Better accessibility support
- **Checkbox Component**: Minor improvements (15 lines changed)
- **PinCode Component**: Enhanced functionality (18 lines changed)
- **RadioGroup Component**: Minor updates (4 lines changed)
- **Tab Components**: Improved animations and transitions
  - `Tab`: Enhanced panel transitions (13 lines changed)
  - `TabSelect`: Minor improvements (2 lines changed)
- **Vite Configuration**: Updated build configuration
  - Enhanced plugin setup
  - Improved build optimization

### Fixed

- **Input Components**: Fixed various edge cases and bugs
- **Auth Components**: Fixed `ResetPinForm` component issues (4 lines changed)
- **Layout Components**: Fixed responsive layout issues in classic and minimal layouts

### Documentation

- **Storybook**: Major documentation updates
  - Expanded `01-introduction.mdx` with comprehensive library overview (650+ lines)
  - Removed fragmented MDX documentation files (consolidated into introduction)
  - Updated all input component stories with better examples
  - Added new Storybook stories for carousel components

## [1.1.1] - 2025-11-10

### Changed

- **Package**: Published beta version to npm
  - Updated package.json version
  - Prepared for beta release

## [1.1.0] - 2024-12-19

### Added

- **Radio Component**: Enhanced hover experience when radio is checked
  - Added darker color on hover (`checked:hover:enabled:bg-*/90` or `checked:hover:enabled:bg-*-600`)
  - Added subtle scale effect (`checked:hover:enabled:scale-105`)
  - Improved transitions with `transition-all duration-200`
- **Checkbox Component**: Enhanced hover experience when checkbox is checked
  - Added darker color on hover for checked state
  - Added subtle scale effect on hover
  - Improved transitions for smoother animations
- **PinCode Component**: Hide native number input spinners
  - Added styles to hide webkit and moz spinners when `type="number"`
  - Improved visual consistency for numeric pin codes

### Changed

- **Radio Component**: Removed "DEFAULT" values
  - Changed default `size` from `'DEFAULT'` to `'md'`
  - Changed default `color` from `'DEFAULT'` to `'primary'`
  - Updated internal class mappings to use explicit values
- **RadioGroup Component**: Removed "DEFAULT" values
  - Changed default `size` from `'DEFAULT'` to `'md'`
  - Changed default `color` from `'DEFAULT'` to `'primary'`
  - Updated Storybook stories to reflect new defaults
- **PinCode Component**: Removed "DEFAULT" values
  - Changed default `size` from `'DEFAULT'` to `'md'`
  - Changed default `rounded` from `'DEFAULT'` to `'md'`
  - Changed default `color` from `'DEFAULT'` to `'primary'`
  - Updated internal class mappings (`inputClasses.size`, `inputClasses.rounded`, `inputClasses.variant.*.color`)
  - Updated Storybook stories to reflect new defaults

### Fixed

- **Radio Component**: Fixed variant and color props not displaying correctly
  - Added `appearance-none` to remove native browser styles
  - Implemented custom checked indicator using `peer-checked` utility
  - Fixed color classes to properly apply `checked:border-*` and `checked:bg-*` styles
- **PinCode Component**: Fixed native number input spinners appearing in numeric pin codes
  - Added cross-browser support for hiding spinners (Chrome, Safari, Edge, Firefox)

### Documentation

- Updated Storybook stories for Radio, RadioGroup, and PinCode components
  - Removed "DEFAULT" from argTypes options
  - Updated default args to use explicit values (`'md'`, `'primary'`)
  - Ensured consistency across all form component stories

## [Unreleased]

### Changed

- Future improvements and enhancements

## [1.0.0] - Initial Release

### Added

- **Input Component**:
  - Password visibility toggle with eye icon
  - Custom date picker with year selection
  - Support for multiple date formats (DD-MM-YYYY, MM-DD-YYYY, YYYY-MM-DD, DD/MM/YYYY, MM/DD/YYYY, YYYY/MM/DD)
  - Default date format: DD-MM-YYYY
- **InputSearcher Component**:
  - Internal state management (removed external `value` and `onChange` props)
  - Option filtering after 3 characters typed
  - Error message display when no matches found (after 3+ characters)
  - Text highlighting for matching characters in dropdown options
  - Multiple selection support with `multiple` prop
  - Selected options displayed as chips below the input
  - Custom error message support via `noMatchesMessage` prop
- **Tab Component**:
  - Animated tab panel transitions using Framer Motion
  - Smooth fade and slide animations

### Changed

- **Input Component**:
  - Improved `onChange` prop handling to prevent read-only warnings
  - Enhanced date picker UI with custom calendar dropdown
- **InputSearcher Component**:
  - Refactored to be internally controlled
  - Improved state management to prevent infinite loops
  - Enhanced user experience with better error handling

### Fixed

- **Input Component**: Fixed `onChange` prop not being passed to native input element
- **InputSearcher Component**:
  - Fixed infinite loop issues with `useEffect` dependencies
  - Fixed input not being writable
  - Fixed state synchronization with `initialValue` prop

---

## Version History

- **2.0.4** - Charts system (6 components), new UI components (Card, InfoCard, KeyValueRow, Pagination, Stepper, TabModal), complete removal of @headlessui/react, recharts 3.8.1
- **2.0.3** - Removed Storybook, new Tooltip component, major theme/component refactoring, migrated from Jest to Vitest, upgraded Nx to 22.5.2
- **2.0.2** - Responsive navigation menu improvements with dynamic text sizing
- **2.0.0** - Major release with advanced routing system (Standalone & MFE), enhanced theming (34+ presets, 12-layer architecture), comprehensive documentation improvements, and architectural pattern support
- **1.2.0** - Major input components update, new carousel system, and comprehensive improvements
- **1.1.1** - Beta version publication
- **1.1.0** - Enhanced form components with improved hover states, removed DEFAULT values, and bug fixes
- **1.0.0** - Initial release with core form components and UI elements

## Migration Notes

### Version 2.0.4 Migration

If you're upgrading from version 2.0.3 to 2.0.4:

- **`@headlessui/react` Removed**: This dependency is no longer required. You can remove it from your project if not used elsewhere
- **Tab/TabSelect**: API remains the same — no breaking changes in props or behavior
- **ToggleBar**: Same props (`checked`, `onChange`) — internal implementation changed but external API is identical
- **InputSearcher**: TypeScript interface now explicitly exported as `InputSearcherProps`
- **Charts**: New module available at `import { BarChart, LineChart, ... } from '@e-burgos/tucu-ui'`
- **Recharts Peer Dependency**: If using charts, ensure `recharts >= 3.8.1` is installed
- **React Types**: Updated to `@types/react@^19.2.14` — ensure compatibility with your React version

### Version 2.0.3 Migration

If you're upgrading from version 2.0.2 to 2.0.3:

- **Storybook Removed**: Storybook is no longer included. Use the demo app for interactive documentation
- **Button `tooltip` Prop**: Changed from `string` to `React.ReactNode`. Existing string values still work
- **Button Tooltip Props**: New optional props `tooltipPlacement`, `tooltipColor`, `tooltipArrow` available
- **Testing**: Migrated from Jest to Vitest. Update test configuration accordingly
- **Nx**: Upgraded to Nx 22.5.2. Run `pnpm install` to update dependencies

### Version 2.0.0 Migration

If you're upgrading from version 1.x to 2.0.0:

- **Architectural Patterns**: The `ThemeProvider` now supports two patterns:
  - **Standalone** (default): No changes needed if using `menuItems` - this is the default behavior
  - **MFE**: Set `architecturalPatterns="mfe"` and provide `basePath` and `appRoutesConfig`
- **Breaking**: Removed `architecturalPatterns="single"` - use `"standalone"` instead (or omit it, as it's the default)
- **Type Safety**: TypeScript will now enforce correct props for each architectural pattern
- **Color Presets**: Expanded from 26+ to 34+ presets with 12-layer architecture
- **Documentation**: All documentation has been updated with new patterns and examples

### Tailwind CSS v4 Migration (v1.1.0+)

If you're upgrading from a version before the Tailwind v4 migration:

- **Required**: Update to Tailwind CSS v4 (`>=4.0.0`) in your project
- **Breaking**: The library no longer includes custom Tailwind utility CSS files
- **Breaking**: `tailwind.config.js` configuration has changed - refer to Tailwind v4 documentation
- **Note**: All styles are now consolidated in `globals.css`
- **Action**: Ensure your project uses Tailwind CSS v4 to avoid compatibility issues

### Package Manager Migration (v1.1.0+)

- The project now uses `pnpm` as the package manager
- If contributing, ensure you have `pnpm` installed
- Dependencies are managed through `pnpm` workspace configuration
