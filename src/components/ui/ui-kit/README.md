# Noders UI kit (generated)

The shadcn CLI installed these files from the `@noders` registry. Do not change them by hand.

- Source: noders/ui-kit, branch `feature/kit-parts-typography` (noders-team/ui-kit#2, stacked on #1), commit `9ea4698` (2026-10-06). It has stage 6a (LineChart, ChartContainer, ChartTooltip, chart-scale), the DataTable sticky header, the NetworkSwitcher chain look with `DropdownMenuArrow`, the StatCard `icon`, DashboardList, and the super-app typography (`body-default`, `label-text`, `body-lg`, `body-article`, `body-xs`, `table-link`, `table-header`, `chip-text`, `code-text`, `gradient-text`, the JetBrains Mono font token, the opt-in `styles/typography-base.css`, and the kit parts that use these utilities), which are not on `main` of the kit yet.
- Update: `npx shadcn@latest add @noders/<item> --overwrite` with `GITHUB_TOKEN` set (see `components.json`). Until the kit PRs merge, an update from GitHub `main` removes the parts and the typography above.
- Fonts: `src/app/layout.tsx` loads Inter, Space Grotesk, and JetBrains Mono with `next/font`, and `src/app/globals.css` gives them to the kit (`--Body-font-family`, `--Headline-font-family`, `--mono-font-family`).
- Kit gaps: local parts in `src/components/local-ui/` and `src/components/wallet/`.
