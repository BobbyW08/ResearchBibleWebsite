import * as migration_20261013_000000_init_community_collections from './20261013_000000_init_community_collections';
import * as migration_20261019_000000_research_bibles_sync_state from './20261019_000000_research_bibles_sync_state';
import * as migration_20261220_000000_guide_feedback from './20261220_000000_guide_feedback';
import * as migration_20261222_000000_faq_category from './20261222_000000_faq_category';
import * as migration_20261222_000100_visitor_profiles_read_slugs from './20261222_000100_visitor_profiles_read_slugs';
import * as migration_20261230_000000_visitor_profiles_library_fields from './20261230_000000_visitor_profiles_library_fields';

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
  {
    up: migration_20261222_000100_visitor_profiles_read_slugs.up,
    down: migration_20261222_000100_visitor_profiles_read_slugs.down,
    name: '20261222_000100_visitor_profiles_read_slugs',
  },
  {
    up: migration_20261230_000000_visitor_profiles_library_fields.up,
    down: migration_20261230_000000_visitor_profiles_library_fields.down,
    name: '20261230_000000_visitor_profiles_library_fields',
  },
];
