import type { Schema, Struct } from '@strapi/strapi';

export interface AwarenessModuleSection extends Struct.ComponentSchema {
  collectionName: 'components_awareness_module_sections';
  info: {
    displayName: 'Section';
    icon: 'layout';
  };
  attributes: {
    body: Schema.Attribute.Blocks;
    heading: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface PainPointBackfire extends Struct.ComponentSchema {
  collectionName: 'components_pain_point_backfires';
  info: {
    displayName: 'Backfire';
    icon: 'alert-triangle';
  };
  attributes: {
    body: Schema.Attribute.Text & Schema.Attribute.Required;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface PainPointTry extends Struct.ComponentSchema {
  collectionName: 'components_pain_point_tries';
  info: {
    displayName: 'Try';
    icon: 'check';
  };
  attributes: {
    details: Schema.Attribute.Text & Schema.Attribute.Required;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedDeepDive extends Struct.ComponentSchema {
  collectionName: 'components_shared_deep_dives';
  info: {
    displayName: 'Deep Dive Link';
    icon: 'link';
  };
  attributes: {
    href: Schema.Attribute.String;
    label: Schema.Attribute.String;
  };
}

export interface SharedRelatedLink extends Struct.ComponentSchema {
  collectionName: 'components_shared_related_links';
  info: {
    displayName: 'Related Link';
    icon: 'link';
  };
  attributes: {
    href: Schema.Attribute.String & Schema.Attribute.Required;
    label: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'awareness-module.section': AwarenessModuleSection;
      'pain-point.backfire': PainPointBackfire;
      'pain-point.try': PainPointTry;
      'shared.deep-dive': SharedDeepDive;
      'shared.related-link': SharedRelatedLink;
    }
  }
}
