import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Displays paging information for robots.
 *
 * @example
 * ```html
 * @if (displayPaging$ | async) {
 *   <ish-product-list-paging
 *     [currentPage]="currentPage$ | async"
 *     [pageIndices]="pageIndices$ | async"
 *   />
 * }
 * ```
 */
@Component({
  selector: 'ish-product-list-paging',
  standalone: false,
  templateUrl: './product-list-paging.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductListPagingComponent {
  readonly currentPage = input.required<number>();
  readonly pageIndices = input.required<
    {
      value: number;
      display: string;
    }[]
  >();
  readonly fragmentOnRouting = input<string>(undefined);
}
