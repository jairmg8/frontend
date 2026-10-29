import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { Toast } from 'primeng/toast';
import { TemaService } from './core/tema.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Toast, ConfirmDialog],
  template: `
    <router-outlet />
    <p-toast position="top-center" [breakpoints]="{ '640px': { width: '92vw', left: '4vw', right: '4vw' } }" />
    <p-confirmdialog [style]="{ width: '420px' }" [breakpoints]="{ '640px': '92vw' }" />
  `,
})
export class App {
  // Se instancia al inicio para aplicar el tema guardado/sistema
  protected readonly tema = inject(TemaService);
}
