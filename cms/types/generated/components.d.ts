import type { Schema, Struct } from '@strapi/strapi';

export interface AboutParagraph extends Struct.ComponentSchema {
  collectionName: 'components_about_paragraphs';
  info: {
    displayName: 'Paragraph';
    icon: 'align-left';
  };
  attributes: {
    paragraph: Schema.Attribute.Text & Schema.Attribute.Required;
  };
}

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

export interface FaqItem extends Struct.ComponentSchema {
  collectionName: 'components_faq_items';
  info: {
    displayName: 'Item';
    icon: 'question';
  };
  attributes: {
    answer: Schema.Attribute.Text & Schema.Attribute.Required;
    category: Schema.Attribute.Enumeration<
      ['what-this-is', 'cost-scheduling', 'safety-boundaries', 'organizations']
    >;
    question: Schema.Attribute.String & Schema.Attribute.Required;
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

export interface ShortGuideChecklistItem extends Struct.ComponentSchema {
  collectionName: 'components_short_guide_checklist_items';
  info: {
    displayName: 'Checklist Item';
    icon: 'check';
  };
  attributes: {
    text: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface ShortGuideStat extends Struct.ComponentSchema {
  collectionName: 'components_short_guide_stats';
  info: {
    displayName: 'Stat';
    icon: 'chart-bar';
  };
  attributes: {
    label: Schema.Attribute.String & Schema.Attribute.Required;
    value: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'about.paragraph': AboutParagraph;
      'awareness-module.section': AwarenessModuleSection;
      'faq.item': FaqItem;
      'pain-point.backfire': PainPointBackfire;
      'pain-point.try': PainPointTry;
      'shared.deep-dive': SharedDeepDive;
      'shared.related-link': SharedRelatedLink;
      'short-guide.checklist-item': ShortGuideChecklistItem;
      'short-guide.stat': ShortGuideStat;
    }
  }
}
