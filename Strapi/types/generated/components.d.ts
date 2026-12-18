import type { Schema, Struct } from '@strapi/strapi';

export interface StoryStat extends Struct.ComponentSchema {
  collectionName: 'components_story_stats';
  info: {
    description: 'A key number on a customer story page (value + label).';
    displayName: 'Stat';
    icon: 'chartBubble';
  };
  attributes: {
    label: Schema.Attribute.String;
    value: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'story.stat': StoryStat;
    }
  }
}
