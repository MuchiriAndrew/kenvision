import * as migration_20261203_071205_init from './20261203_071205_init';
import * as migration_20261217_123603_wordpress_content from './20261217_123603_wordpress_content';
import * as migration_20261217_kenvision_tumizi from './20261217_kenvision_tumizi';

export const migrations = [
  {
    up: migration_20261203_071205_init.up,
    down: migration_20261203_071205_init.down,
    name: '20261203_071205_init',
  },
  {
    up: migration_20261217_kenvision_tumizi.up,
    down: migration_20261217_kenvision_tumizi.down,
    name: '20261217_kenvision_tumizi'
  },
  {
    up: migration_20261217_123603_wordpress_content.up,
    down: migration_20261217_123603_wordpress_content.down,
    name: '20261217_123603_wordpress_content',
  },

];
