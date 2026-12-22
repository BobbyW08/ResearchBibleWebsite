import * as migration_20261013_000000_init_community_collections from './20261013_000000_init_community_collections';
import * as migration_20261019_000000_research_bibles_sync_state from './20261019_000000_research_bibles_sync_state';
import * as migration_20261220_000000_guide_feedback from './20261220_000000_guide_feedback';
import * as migration_20261222_000000_faq_category from './20261222_000000_faq_category';

export const migrations = [
  {
    up: migration_20261013_000000_init_community_collections.up,
    down: migration_20261013_000000_init_community_collections.down,
    name: '20261013_000000_init_community_collections',
  },
  {
    up: migration_20261019_000000_research_bibles_sync_state.up,
    down: migration_20261019_000000_research_bibles_sync_state.down,
    name: '20261019_000000_research_bibles_sync_state',
  },
  {
    up: migration_20261220_000000_guide_feedback.up,
    down: migration_20261220_000000_guide_feedback.down,
    name: '20261220_000000_guide_feedback',
  },
  {
    up: migration_20261222_000000_faq_category.up,
    down: migration_20261222_000000_faq_category.down,
    name: '20261222_000000_faq_category',
  },
];
