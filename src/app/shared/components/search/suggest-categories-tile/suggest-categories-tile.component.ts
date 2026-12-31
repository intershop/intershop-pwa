import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, ReplaySubject } from 'rxjs';

import { ShoppingFacade } from 'ish-core/facades/shopping.facade';
import { CategoryView } from 'ish-core/models/category-view/category-view.model';
import { PipesModule } from 'ish-core/pipes.module';
import { HighlightPipe } from 'ish-core/pipes/highlight.pipe';
import { CategoryImageComponent } from 'ish-shared/components/category/category-image/category-image.component';

@Component({
  selector: 'ish-suggest-categories-tile',
  imports: [AsyncPipe, CategoryImageComponent, HighlightPipe, PipesModule, RouterLink],
  templateUrl: './suggest-categories-tile.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuggestCategoriesTileComponent implements OnInit {
  readonly categoryUniqueId = input.required<string>();
  readonly inputTerms$ = input(new ReplaySubject<string>(1));
  readonly routeChange = output<void>();

  category$: Observable<CategoryView>;

  constructor(private shoppingFacade: ShoppingFacade) {}

  ngOnInit() {
    this.category$ = this.shoppingFacade.category$(this.categoryUniqueId());
  }

  handleInputFocus(): void {
    this.routeChange.emit();
  }
}
