import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { Observable } from 'rxjs';

import { AppFacade } from 'ish-core/facades/app.facade';
import { BreadcrumbItem } from 'ish-core/models/breadcrumb-item/breadcrumb-item.interface';

/**
 * component for setting the breadcrumb trail of a specific page
 *
 * Breadcrumbs can be set in two specific ways:
 * - setting the 'breadcrumbData' field as routing data
 * - dispatching a setBreadcrumbData action in an effect
 */
@Component({
  selector: 'ish-breadcrumb',
  standalone: false,
  templateUrl: './breadcrumb.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BreadcrumbComponent implements OnInit {
  readonly separator = input<string>(undefined);
  readonly showHome = input(true);
  readonly account = input<boolean>(undefined);

  trail$: Observable<BreadcrumbItem[]>;

  constructor(private appFacade: AppFacade) {}

  ngOnInit() {
    this.trail$ = this.appFacade.breadcrumbData$;
  }

  /**
   * Bootstrap divider override. A provided separator (including an empty string to remove the divider)
   * sets the '--bs-breadcrumb-divider' custom property; otherwise the Bootstrap default is used.
   */
  get dividerStyle(): Record<string, string> {
    const separator = this.separator();
    if (typeof separator !== 'string') {
      return {};
    }
    // escape backslashes and single quotes so the value stays a valid quoted CSS string
    const escaped = separator.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    return { '--bs-breadcrumb-divider': `'${escaped}'` };
  }
}
