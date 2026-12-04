import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';

import { AppFacade } from 'ish-core/facades/app.facade';
import { DeviceType } from 'ish-core/models/viewtype/viewtype.types';

import { CopilotEmbeddedContext, CopilotEmbeddedContextFacade } from '../../facades/copilot-embedded-context.facade';
import { CopilotEmbeddedProductHelper } from '../../models/copilot-embedded-product/copilot-embedded-product.helper';

/**
 * The Copilot Embedded page lays out the chat and results components.
 *
 * The query parameter `skus` starts a new conversation that asks for more information on the given products, e.g.,
 * `/copilot?skus=915068,677755`; an empty `skus` starts a new, empty conversation.
 */
@Component({
  selector: 'ish-copilot-embedded-page',
  standalone: false,
  templateUrl: './copilot-embedded-page.component.html',
  styleUrls: ['./copilot-embedded-page.component.scss'],
  providers: [CopilotEmbeddedContextFacade],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CopilotEmbeddedPageComponent implements OnInit {
  deviceType$: Observable<DeviceType> = this.appFacade.deviceType$;
  context$: Observable<CopilotEmbeddedContext> = this.context.select();

  activeNavId = 'chat';

  private route = inject(ActivatedRoute);
  private router = inject(Router);

  constructor(
    private appFacade: AppFacade,
    private context: CopilotEmbeddedContextFacade
  ) {}

  ngOnInit() {
    // the conversation lives in the browser storage, so it is started in the browser only
    if (!SSR) {
      this.startConversationFromQueryParams();
    }
  }

  resetSession() {
    this.context.reset();
  }

  // UC-002 BR-001: The skus query parameter starts a new conversation that replaces the kept one.
  private startConversationFromQueryParams() {
    const params = this.route.snapshot.queryParamMap;
    if (!params.has('skus')) {
      return;
    }
    this.context.startConversation(CopilotEmbeddedProductHelper.parseSkus(params.get('skus')));
    // a reload or a back navigation must not start the conversation again
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { skus: undefined },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
