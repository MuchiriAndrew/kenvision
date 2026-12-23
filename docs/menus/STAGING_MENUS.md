# Shared navigation on staging

Desktop and mobile read the same `menuConfiguration` field in Site Settings, labelled **Desktop, mobile and footer menus**. This JSON editor holds the complete menu hierarchy and supports three levels. Existing flat Navigation remains the fallback for environments without the new configuration.

Each `nav` item has a `label`, `href`, `kind` (`mega`, `list`, or `link`) and optional `children`. Children use the same label/href/children structure. `foot` adds links beneath a dropdown. `cta` controls the course shop button. `top` controls social/contact/map links. `footer`, `videos` and `products` control the additional footer sections. Existing Footer Columns, Legal Links, logo and address remain editable in their existing settings.

The captured data is in `menu_data.json`; `old_menus.json` is the original menu extraction. Desktop menus open on hover; the training menu lists the five course groups on the left and shows the hovered group's courses on the right. Clicking a label still opens its page. On touch screens the first tap opens and the second follows the link. Keyboard: the chevron button or Down arrow opens, Escape closes. Below 1101px a modal drawer slides in with focus containment and background scroll locking; one section is open per level. Animations are off for visitors who ask for reduced motion.

When a top-level label contains a year, a matching "YR 2027:" prefix is hidden on the links beneath it. Other years, such as "YR 2026/7:", stay visible. The CMS text is unchanged. Icons are inline SVG in `app/components/MenuIcon.vue`; a new social network needs an icon added there.

The schema change is additive: apply `deploy/client/menu-migration.sql` before deploying the CMS. Backups of staging DB and previous release settings are under `/var/backups/kenvision/`. Reverting images preserves the menu JSON and existing content.

Only staging is deployed by this change; apex/www stay on the WordPress site.

Before deployment, all 40 unique destinations from the captured menu returned HTTP 200 after redirects. Seven explicit CMS aliases preserve the live 2027 property-security URLs while using the existing imported schedule content. Their SQL is in `deploy/client/menu-aliases.sql`. These aliases preserve routes; they do not change the historical dates or fees inside the imported pages.

Browser acceptance on 22 December: footer rendered four captured menu links, four video links, five featured course links and five social links. At 390px the drawer expanded both top-level and nested sections without horizontal document overflow. Opening focused the close button and locked background scrolling; Escape removed the drawer, restored scrolling and returned focus to the menu trigger. Frontend and CMS TypeScript checks passed. Both staging services became healthy after deployment.
