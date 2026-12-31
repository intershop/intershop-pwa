import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  OnInit,
  Type,
  ViewContainerRef,
  createNgModule,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormArray, FormGroup, Validators } from '@angular/forms';
import { from } from 'rxjs';
import { switchMap, take } from 'rxjs/operators';

import { whenTruthy } from 'ish-core/utils/operators';

import { CaptchaFacade, CaptchaTopic } from '../../facades/captcha.facade';

interface LoadedCaptcha {
  component: Type<unknown>;
  ngModule: Type<unknown>;
  inputs: Record<string, unknown>;
}

/**
 * The Captcha Component
 *
 * Displays a captcha form control (V2) or widget (V3) if the captchaV2 or the captchaV3 feature is enabled.
 * It expects the given form to have the form controls for the captcha (controlName) and the captcha action (actionControlName).
 * If the captcha is confirmed the captcha form control contains the captcha response token provided by the captcha service.
 *
 * The parent form supplied must have controls for 'captcha' and 'captchaAction'
 *
 * @example
 * <ish-lazy-captcha cssClass="offset-md-2 col-md-8" topic="contactUs" [form]="form" />
 */
@Component({
  selector: 'ish-lazy-captcha',
  standalone: false,
  templateUrl: './lazy-captcha.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LazyCaptchaComponent implements OnInit, AfterViewInit {
  readonly anchor = viewChild('anchor', { read: ViewContainerRef });

  /**
    form containing the captcha form controls
   */
  readonly form = input.required<FormArray | FormGroup>();

  readonly topic = input.required<CaptchaTopic>();

  /**
    css Class for rendering the captcha V2 control, default='offset-md-4 col-md-8'
   */
  readonly cssClass = input('');

  private destroyRef = inject(DestroyRef);

  constructor(
    private captchaFacade: CaptchaFacade,
    private injector: Injector
  ) {}

  ngOnInit() {
    this.sanityCheck();
  }

  ngAfterViewInit() {
    this.captchaFacade
      .captchaActive$(this.topic())
      .pipe(
        whenTruthy(),
        switchMap(() => this.captchaFacade.captchaVersion$),
        whenTruthy(),
        take(1),
        switchMap(version => from(version === 3 ? this.loadCaptchaV3() : this.loadCaptchaV2())),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(({ component, ngModule, inputs }) => {
        const ngModuleRef = createNgModule(ngModule, this.injector);
        const componentRef = this.anchor().createComponent(component, { ngModuleRef });

        Object.entries(inputs).forEach(([name, value]) => componentRef.setInput(name, value));
      });
  }

  private async loadCaptchaV3(): Promise<LoadedCaptcha> {
    this.actionFormControl.setValue(this.topic());

    // eslint-disable-next-line @typescript-eslint/naming-convention
    const { CaptchaV3Component, CaptchaV3ComponentModule } =
      await import('../../shared/captcha-v3/captcha-v3.component');

    return { component: CaptchaV3Component, ngModule: CaptchaV3ComponentModule, inputs: { parentForm: this.form() } };
  }

  private async loadCaptchaV2(): Promise<LoadedCaptcha> {
    this.formControl.setValidators([Validators.required]);
    this.formControl.updateValueAndValidity();

    // eslint-disable-next-line @typescript-eslint/naming-convention
    const { CaptchaV2Component, CaptchaV2ComponentModule } =
      await import('../../shared/captcha-v2/captcha-v2.component');

    return {
      component: CaptchaV2Component,
      ngModule: CaptchaV2ComponentModule,
      inputs: { cssClass: this.cssClass(), parentForm: this.form() },
    };
  }

  private sanityCheck() {
    if (!this.form()) {
      throw new Error('required input parameter <form> is missing for LazyCaptchaComponent');
    }
    if (!this.formControl) {
      throw new Error(`form control 'captcha' does not exist in the given form for LazyCaptchaComponent`);
    }
    if (!this.actionFormControl) {
      throw new Error(`form control 'captchaAction' does not exist in the given form for LazyCaptchaComponent`);
    }
    if (!this.topic()) {
      throw new Error(`required input parameter <topic> is missing for LazyCaptchaComponent`);
    }
  }

  private get formControl(): AbstractControl {
    return this.form()?.get('captcha');
  }

  private get actionFormControl(): AbstractControl {
    return this.form()?.get('captchaAction');
  }
}
