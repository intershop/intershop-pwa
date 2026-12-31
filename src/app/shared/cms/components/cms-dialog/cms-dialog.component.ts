import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { ContentPageletView } from 'ish-core/models/content-view/content-view.model';
import { CMSComponent } from 'ish-shared/cms/models/cms-component/cms-component.model';

@Component({
  selector: 'ish-cms-dialog',
  standalone: false,
  templateUrl: './cms-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CMSDialogComponent implements CMSComponent {
  readonly pagelet = input<ContentPageletView>(undefined);
}
