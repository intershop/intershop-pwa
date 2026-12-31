/* eslint-disable ish-custom-rules/project-structure */
import { Signal } from '@angular/core';

import { ContentPageletView } from 'ish-core/models/content-view/content-view.model';

export interface CMSComponent {
  pagelet: ContentPageletView | Signal<ContentPageletView>;
}
