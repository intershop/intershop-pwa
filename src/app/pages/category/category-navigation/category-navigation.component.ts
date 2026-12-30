import { ChangeDetectionStrategy, Component, OnChanges, OnInit, input } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { ShoppingFacade } from 'ish-core/facades/shopping.facade';
import { NavigationCategory } from 'ish-core/models/navigation-category/navigation-category.model';

@Component({
  selector: 'ish-category-navigation',
  standalone: false,
  templateUrl: './category-navigation.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryNavigationComponent implements OnInit, OnChanges {
  readonly uniqueId = input.required<string>();

  navigationCategories$: Observable<NavigationCategory[]>;
  currentCategoryId$: Observable<string>;

  constructor(private shoppingFacade: ShoppingFacade) {}

  ngOnInit() {
    this.currentCategoryId$ = this.shoppingFacade.selectedCategory$.pipe(map(c => c?.uniqueId));
  }

  ngOnChanges() {
    this.navigationCategories$ = this.shoppingFacade.navigationCategories$(this.uniqueId());
  }
}
