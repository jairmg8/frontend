import { Component, inject } from '@angular/core';
import { Button } from 'primeng/button';
import { Tooltip } from 'primeng/tooltip';
import { TemaService } from '../core/tema.service';

@Component({
  selector: 'app-tema-toggle',
  imports: [Button, Tooltip],
  template: `
    <p-button [icon]="tema.oscuro() ? 'pi pi-sun' : 'pi pi-moon'" [rounded]="true" [text]="true"
              [ariaLabel]="tema.oscuro() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
              [pTooltip]="tema.oscuro() ? 'Modo claro' : 'Modo oscuro'" tooltipPosition="bottom"
              styleClass="tema-btn" (onClick)="tema.alternar()" />
  `,
  styles: [`:host ::ng-deep .tema-btn { color: inherit !important; }`],
})
export class TemaToggle {
  protected readonly tema = inject(TemaService);
}
