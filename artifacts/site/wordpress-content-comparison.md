# WordPress to Payload content comparison

## Fresh public-site comparison — 22 December 2026

I queried the current WordPress REST API at 08:23 UTC and compared all published Pages, Posts and exposed custom post types to staging by WordPress source ID/type, with original URL path as a fallback. **All 638 current published records matched a staging CMS route; none were missing.** This includes 128 Pages, 108 Posts, 218 course catalogue records, 41 products, 98 events, 26 downloads, 12 venues, 5 organisers, 1 event listing and 1 WooCommerce product table.

The one Post that first appeared unmatched was already in staging. The comparison script was using the REST labels `posts` and `pages` instead of their WordPress post types `post` and `page`; after normalizing those labels, the source ID/type match is complete.

## Attachment recovery

All 39 attachment gaps in the 17 December database audit are now resolved. I downloaded and verified each original file, then created its public media mapping in the staging CMS. Thirty-one mappings were newly created; eight already had the same original file path in staging. The final database comparison finds all 894 source attachment records through their source IDs or exact uploaded paths. Staging has 1,347 legacy asset mappings in total.

## Scope and limits

The older, complete WordPress database snapshot was taken 17 December. Its CSV contains every one of the 1,806 database post records—including drafts, expired content, attachments and plugin-owned records—plus the imported taxonomy archives. The new export on 22 December is from the live public REST API, so it verifies all current published records exposed by WordPress. It cannot enumerate private drafts or plugin records hidden from the public API; those remain covered by the 17 December database inventory only.

“Present” confirms a database record and route mapping. It does not claim identical appearance, full external image availability, or parity for WordPress admin-only plugin settings. Plugin records such as menus, forms, templates and global styles are listed separately in the full CSV because they are not standalone public pages.

## Files

- `wordpress-content-comparison.csv` — all database records from the original snapshot and staging match status.
- `wordpress-public-comparison-2026-12-22.csv` — fresh published content export from today compared with staging.
