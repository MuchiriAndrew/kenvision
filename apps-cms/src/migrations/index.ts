import * as migration_20261203_071205_init from './20261203_071205_init';
import * as migration_20261217_123603_wordpress_content from './20261217_123603_wordpress_content';
import * as migration_20261217_kenvision_tumizi from './20261217_kenvision_tumizi';
import * as migration_20261218_000000_wordpress_structured from './20261218_000000_wordpress_structured';
import * as migration_20261218_000001_media_content_sizes from './20261218_000001_media_content_sizes';
import * as migration_20261223_061943_site_menu from './20261223_061943_site_menu';
import * as migration_20261223_073551_cms_redesign from './20261223_073551_cms_redesign';

export const migrations = [
  {
    up: migration_20261203_071205_init.up,
    down: migration_20261203_071205_init.down,
    name: '20261203_071205_init',
  },
  {
    up: migration_20261217_123603_wordpress_content.up,
    down: migration_20261217_123603_wordpress_content.down,
    name: '20261217_123603_wordpress_content',
  },
  {
    up: migration_20261217_kenvision_tumizi.up,
    down: migration_20261217_kenvision_tumizi.down,
    name: '20261217_kenvision_tumizi',
  },
  {
    up: migration_20261218_000000_wordpress_structured.up,
    down: migration_20261218_000000_wordpress_structured.down,
    name: '20261218_000000_wordpress_structured',
  },
  {
    up: migration_20261218_000001_media_content_sizes.up,
    down: migration_20261218_000001_media_content_sizes.down,
    name: '20261218_000001_media_content_sizes',
  },
  {
    up: migration_20261223_061943_site_menu.up,
    down: migration_20261223_061943_site_menu.down,
    name: '20261223_061943_site_menu',
  },
  {
    up: migration_20261223_073551_cms_redesign.up,
    down: migration_20261223_073551_cms_redesign.down,
    name: '20261223_073551_cms_redesign'
  },
];
