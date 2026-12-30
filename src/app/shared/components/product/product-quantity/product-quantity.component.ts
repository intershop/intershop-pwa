import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { range } from 'lodash-es';
import { Observable, combineLatest } from 'rxjs';
import { filter, map, shareReplay } from 'rxjs/operators';
import { v4 as uuid } from 'uuid';

import { ProductContextFacade } from 'ish-core/facades/product-context.facade';
import { FormsService } from 'ish-shared/forms/utils/forms.service';

@Component({
  selector: 'ish-product-quantity',
  standalone: false,
  templateUrl: './product-quantity.component.html',
  styleUrls: ['./product-quantity.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductQuantityComponent implements OnInit {
  readonly type = input<'counter' | 'input' | 'select'>('counter');
  readonly elementId = input<string>(uuid());

  visible$: Observable<boolean>;
  quantity$: Observable<number>;
  ariaDescribedByIds$: Observable<string>;

  min$: Observable<number>;
  max$: Observable<number>;
  step$: Observable<number>;
  hasQuantityError$: Observable<boolean>;
  quantityError$: Observable<string>;

  selectValues$: Observable<number[]>;

  cannotIncrease$: Observable<boolean>;
  cannotDecrease$: Observable<boolean>;

  constructor(private context: ProductContextFacade) {}

  ngOnInit() {
    this.visible$ = this.context.select('displayProperties', 'quantity');
    this.quantity$ = this.context.select('quantity').pipe(filter(n => typeof n === 'number' && !isNaN(n)));
    const allowZeroQuantity$ = this.context.select('allowZeroQuantity');
    this.min$ = combineLatest([this.context.select('minQuantity'), allowZeroQuantity$]).pipe(
      map(([min, allowZeroQuantity]) => (allowZeroQuantity ? 0 : min))
    );
    this.max$ = this.context.select('maxQuantity');
    this.step$ = this.context.select('stepQuantity');
    this.hasQuantityError$ = this.context.select('hasQuantityError').pipe(shareReplay(1));
    this.quantityError$ = this.context.select('quantityError');
    this.ariaDescribedByIds$ = this.hasQuantityError$.pipe(
      map(hasQuantityError =>
        hasQuantityError ? FormsService.addAriaDescribedById('', `${this.elementId()}-validation-error`) : undefined
      )
    );

    this.selectValues$ = combineLatest([
      this.context.select('minQuantity'),
      this.max$,
      this.step$,
      allowZeroQuantity$,
    ]).pipe(
      map(([min, max, step, allowZeroQuantity]) => [...(allowZeroQuantity ? [0] : []), ...range(min, max + 1, step)])
    );

    this.cannotIncrease$ = combineLatest([this.max$, this.quantity$]).pipe(map(([max, quantity]) => quantity >= max));
    this.cannotDecrease$ = combineLatest([this.context.select('minQuantity'), this.quantity$]).pipe(
      map(([min, quantity]) => quantity <= min)
    );
  }

  private setValue(value: number) {
    this.context.set('quantity', () => value);
  }

  private setNextValue(value: number) {
    const max = this.context.get('maxQuantity');
    const min = this.context.get('minQuantity');
    const step = this.context.get('stepQuantity');
    this.setValue(value > max ? max : value < min ? min : value - (value % step));
  }

  increase() {
    this.setNextValue(this.context.get('quantity') + this.context.get('stepQuantity'));
  }

  decrease() {
    this.setNextValue(this.context.get('quantity') - this.context.get('stepQuantity'));
  }

  change(target: EventTarget) {
    this.setValue(Number.parseInt((target as HTMLDataElement).value, 10));
  }
}
