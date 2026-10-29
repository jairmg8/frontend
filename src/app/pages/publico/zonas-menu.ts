import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Skeleton } from 'primeng/skeleton';
import { ApiService } from '../../core/api.service';
import { mensajeError } from '../../core/errores';
import { ZonaPublica } from '../../core/models';

/** Menu de zonas: se llega sin QR o tocando el logo. Al elegir, abre la pantalla 1 del reporte. */
@Component({
  selector: 'app-zonas-menu',
  imports: [FormsModule, RouterLink, IconField, InputIcon, InputText, Message, Skeleton],
  template: `
    <div class="container narrow">
      <section class="intro">
        <h1>¿Dónde ocurrió?</h1>
        <p class="muted">Elige la zona del terminal. Si escaneaste un código QR, este paso se omite.</p>
      </section>

      @if (error()) { <p-message severity="error">{{ error() }}</p-message> }

      @if (zonas().length > 6) {
        <p-iconfield styleClass="buscar">
          <p-inputicon styleClass="pi pi-search" />
          <input pInputText type="search" [ngModel]="filtro()" (ngModelChange)="filtro.set($event)"
                 placeholder="Buscar zona…" aria-label="Buscar zona" class="w-full" />
        </p-iconfield>
      }

      <div class="zonas" role="list">
        @if (cargando()) {
          @for (i of [1, 2, 3, 4]; track i) { <p-skeleton height="76px" borderRadius="14px" /> }
        }
        @for (z of filtradas(); track z.id) {
          <button type="button" class="zona" role="listitem" (click)="elegir(z)">
            <span class="ico"><i class="pi pi-map-marker"></i></span>
            <span class="txt"><strong>{{ z.nombre }}</strong>@if (z.descripcion) {<small>{{ z.descripcion }}</small>}</span>
            <i class="pi pi-chevron-right flecha"></i>
          </button>
        }
        @if (!cargando() && filtradas().length === 0 && !error()) {
          <p class="empty">No se encontraron zonas.</p>
        }
      </div>

      <p class="small muted center">¿Ya reportaste? <a routerLink="/seguimiento">Consulta el avance con tu código</a>.</p>
    </div>
  `,
  styles: [`
    .intro { margin: .5rem 0 1rem; }
    :host ::ng-deep .buscar { display: block; margin-bottom: 1rem; }
    .zonas { display: grid; gap: .65rem; margin-bottom: 1.5rem; }
    .zona {
      display: flex; align-items: center; gap: .9rem; width: 100%; text-align: left; cursor: pointer; font: inherit;
      padding: 1rem 1.1rem; border-radius: 14px; border: 1px solid var(--app-border); background: var(--app-surface);
      color: var(--app-text); box-shadow: var(--app-shadow); transition: border-color .15s, transform .1s;
    }
    .zona:hover { border-color: var(--p-primary-color); }
    .zona:active { transform: scale(.99); }
    .zona:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .ico { flex: none; width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center;
      background: var(--app-soft); color: var(--p-primary-color); font-size: 1.15rem; }
    .txt { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .txt small { color: var(--app-muted); font-size: .82rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .flecha { color: var(--app-muted); }
    .center { text-align: center; }
  `],
})
export class ZonasMenuPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  protected readonly zonas = signal<ZonaPublica[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly filtro = signal('');
  protected readonly filtradas = computed(() => {
    const f = this.filtro().trim().toLowerCase();
    return f ? this.zonas().filter((z) => (z.nombre + ' ' + (z.descripcion ?? '')).toLowerCase().includes(f)) : this.zonas();
  });

  ngOnInit(): void {
    this.api.catalogos().subscribe({
      next: (c) => { this.zonas.set(c.zonas); this.cargando.set(false); },
      error: (e) => { this.error.set(mensajeError(e)); this.cargando.set(false); },
    });
  }

  protected elegir(z: ZonaPublica): void {
    this.router.navigate(['/r', z.codigoQR]);
  }
}
