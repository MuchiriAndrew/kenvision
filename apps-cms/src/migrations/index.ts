import * as migration_20261203_071205_init from './20261203_071205_init';

export const migrations = [
  {
    up: migration_20261203_071205_init.up,
    down: migration_20261203_071205_init.down,
    name: '20261203_071205_init'
  },
];
