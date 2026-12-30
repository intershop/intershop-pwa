import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'ish-category-list',
  standalone: false,
  templateUrl: './category-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryListComponent {
  readonly categories = input.required<string[]>();
}
