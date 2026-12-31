import { ChangeDetectionStrategy, ChangeDetectorRef, Component, afterNextRender, input } from '@angular/core';
import { Observable, combineLatest, map } from 'rxjs';

import { CMSFacade } from 'ish-core/facades/cms.facade';
import { ContentPageletEntryPointView, ContentPageletView } from 'ish-core/models/content-view/content-view.model';
import { DesignViewService } from 'ish-core/utils/design-view/design-view.service';

@Component({
  selector: 'ish-content-design-view-wrapper',
  standalone: false,
  templateUrl: './content-design-view-wrapper.component.html',
  styleUrls: ['./content-design-view-wrapper.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContentDesignViewWrapperComponent {
  // pagelet parameter
  readonly pageletId = input<string>(undefined);
  // slot parameters
  readonly slotId = input<string>(undefined);
  readonly pagelet = input<ContentPageletView>(undefined);
  // include parameter
  readonly include = input<ContentPageletEntryPointView>(undefined);

  pagelet$: Observable<ContentPageletView>;
  type: 'include' | 'pagelet' | 'slot';

  isDesignViewMode = false;

  isPageletSelected$: Observable<boolean>;
  isPageletPreviewed$: Observable<boolean>;
  shouldScroll$: Observable<boolean>;

  constructor(
    private cmsFacade: CMSFacade,
    private designViewService: DesignViewService,
    private cdRef: ChangeDetectorRef
  ) {
    afterNextRender(() => {
      this.isDesignViewMode = this.designViewService.isDesignViewMode();
      if (this.isDesignViewMode) {
        this.initializeComponent();
        this.cdRef.markForCheck();
      }
    });
  }

  onPageletHover() {
    const pageletId = this.pageletId();
    if (this.isDesignViewMode && pageletId) {
      this.triggerAction(pageletId, 'pageletPreview');
    }
  }

  onPageletLeave() {
    if (this.isDesignViewMode) {
      this.triggerAction(undefined, 'pageletPreview');
    }
  }

  triggerAction(id: string, action: string) {
    this.designViewService.messageToHost({ type: 'dv-clientAction', payload: { id, action } });
  }

  private initializeComponent() {
    const pageletId = this.pageletId();
    if (pageletId) {
      this.type = 'pagelet';
      this.pagelet$ = this.cmsFacade.pagelet$(pageletId);

      this.isPageletSelected$ = this.cmsFacade.designViewSelectedPageletId$.pipe(
        map(id => (this.isDesignViewMode ? this.pageletId() === id : false))
      );

      this.isPageletPreviewed$ = combineLatest([
        this.cmsFacade.designViewPreviewedPageletId$,
        this.cmsFacade.designViewSelectedPageletId$,
      ]).pipe(
        map(([previewedId, selectedId]) => {
          const pageletIdValue = this.pageletId();
          return this.isDesignViewMode && pageletIdValue === previewedId && pageletIdValue !== selectedId;
        })
      );

      this.shouldScroll$ = this.cmsFacade.designViewScrollToPageletId$.pipe(
        map(id => this.isDesignViewMode && id === this.pageletId())
      );
    } else if (this.slotId()) {
      this.type = 'slot';
    } else if (this.include()) {
      this.type = 'include';
    }
  }
}
