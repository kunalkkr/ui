import { Directive, inject, input, effect, TemplateRef, ViewContainerRef } from '@angular/core';
import { TokenService } from '../../core/token/token.service';
import { SaPermission } from '../../core/models/enums.model';

@Directive({
  selector: '[vySaPermission]',
  standalone: true,
})
export class SaPermissionDirective {
  private readonly tpl = inject(TemplateRef<unknown>);
  private readonly vcr = inject(ViewContainerRef);
  private readonly tokenService = inject(TokenService);

  readonly vySaPermission = input.required<SaPermission | SaPermission[]>();

  constructor() {
    effect(() => {
      const perm = this.vySaPermission();
      const codes = Array.isArray(perm) ? perm : [perm];
      const allowed = codes.some(c => this.tokenService.hasSAPermission(c));
      this.vcr.clear();
      if (allowed) this.vcr.createEmbeddedView(this.tpl);
    });
  }
}
