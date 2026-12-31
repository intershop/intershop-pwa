import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { HttpError } from 'ish-core/models/http-error/http-error.model';

/**
 * The Server Error Page Component informs the user about an occurred error on server side.
 *
 * @example
 * <ish-server-error-page [error]="generalError" />
 */
@Component({
  selector: 'ish-server-error',
  standalone: false,
  templateUrl: './server-error.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServerErrorComponent {
  /**
   * The occurred error.
   */
  readonly error = input.required<HttpError | string>();
  readonly type = input<string>(undefined);

  expanded = false;

  get httpError() {
    return this.error() as HttpError;
  }

  get stringError() {
    return this.error() as string;
  }

  expand() {
    this.expanded = true;
  }
}
