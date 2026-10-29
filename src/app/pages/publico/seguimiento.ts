import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Timeline } from 'primeng/timeline';
import { ApiService } from '../../core/api.service';
import { mensajeError } from '../../core/errores';
import { EtiquetaPipe } from '../../core/etiquetas';
import { Seguimiento } from '../../core/models';
import { EstadoTag } from '../../shared/estado-tag';

const PASOS = ['NUEVO', 'EN_REVISION', 'EN_PROCESO', 'SUBSANADO', 'CERRADO'];

@Component({
  selector: 'app-seguimiento',
  imports: [FormsModule, DatePipe, EtiquetaPipe, EstadoTag, Button, InputText, Message, Timeline],
  template: `
    <div class="container narrow">
      <div class="page-head">
        <div>
          <h1>Seguimiento de reporte</h1>
          <p class="muted">Ingresa el código que recibiste al enviar tu reporte.</p>
        </div>
      </div>

      <form class="card buscar" (ngSubmit)="buscar()">
        <input pInputText name="codigo" [ngModel]="texto()" (ngModelChange)="texto.set($event)" placeholder="SIM-XXXXXXXX"
               autocomplete="off" class="mono codigo" aria-label="Código de seguimiento" maxlength="20" />
        <p-button type="submit" label="Consultar" icon="pi pi-search" [loading]="cargando()" [disabled]="!texto().trim()" />
      </form>

      @if (error()) { <p-message severity="error" class="mt">{{ error() }}</p-message> }

      @if (resultado(); as r) {
        <div class="card mt">
          <div class="card-title">
            <div>
              <div class="mono small muted">{{ r.codigoSeguimiento }}</div>
              <h2>{{ r.tipo | etiqueta }} · {{ r.zona }}</h2>
            </div>
            <app-estado [estado]="r.estado" />
          </div>

          <ol class="steps" aria-label="Avance del reporte">
            @for (p of pasos; track p; let i = $index) {
              <li [class.done]="i <= indiceActual()" [class.current]="i === indiceActual()">
                <span class="dot">@if (i < indiceActual()) { <i class="pi pi-check"></i> } @else { {{ i + 1 }} }</span>
                <span class="lbl">{{ p | etiqueta }}</span>
              </li>
            }
          </ol>

          <dl class="dl">
            <dt>Registrado</dt><dd>{{ r.fechaReporte | date: 'dd/MM/yyyy HH:mm' }}</dd>
            @if (r.fechaCierre) { <dt>Cerrado</dt><dd>{{ r.fechaCierre | date: 'dd/MM/yyyy HH:mm' }}</dd> }
          </dl>

          <h3 class="mt">Historial</h3>
          @if (r.historial.length) {
            <p-timeline [value]="r.historial">
              <ng-template #content let-h>
                <div class="hist">
                  <app-estado [estado]="h.estado" />
                  <span class="small muted">{{ h.fecha | date: 'dd/MM/yyyy HH:mm' }}</span>
                  @if (h.comentario) { <p class="small">{{ h.comentario }}</p> }
                </div>
              </ng-template>
            </p-timeline>
          } @else {
            <p class="muted small">Tu reporte fue recibido y está pendiente de revisión por SSOMA.</p>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .buscar { display: flex; gap: .6rem; flex-wrap: wrap; }
    .codigo { flex: 1; min-width: 180px; text-transform: uppercase; letter-spacing: .06em; }
    .mt { margin-top: 1rem; display: block; }
    .steps { list-style: none; padding: 0; margin: 1.25rem 0; display: grid; grid-template-columns: repeat(5, 1fr); gap: .25rem; }
    .steps li { display: flex; flex-direction: column; align-items: center; gap: .35rem; text-align: center; position: relative; }
    .steps li:not(:first-child)::before { content: ''; position: absolute; top: 15px; right: 50%; width: 100%; height: 3px; background: var(--app-border); z-index: 0; }
    .steps li.done:not(:first-child)::before { background: var(--p-primary-color); }
    .dot { position: relative; z-index: 1; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
      background: var(--app-surface); border: 2px solid var(--app-border); font-weight: 700; font-size: .85rem; color: var(--app-muted); }
    .done .dot { background: var(--p-primary-color); border-color: var(--p-primary-color); color: var(--p-primary-contrast-color); }
    .current .dot { box-shadow: 0 0 0 4px var(--p-highlight-background); }
    .lbl { font-size: .72rem; color: var(--app-muted); font-weight: 600; }
    .hist { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; padding-bottom: .75rem; }
    .hist p { width: 100%; margin: 0; }
    :host ::ng-deep .p-timeline-event-opposite { display: none; }
  `],
})
export class SeguimientoPage {
  readonly codigo = input<string>();
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  protected readonly pasos = PASOS;
  protected readonly texto = signal('');
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly resultado = signal<Seguimiento | null>(null);
  protected readonly indiceActual = computed(() => PASOS.indexOf(this.resultado()?.estado ?? ''));

  constructor() {
    effect(() => {
      const c = this.codigo();
      if (c) { this.texto.set(c); this.consultar(c); }
    });
  }

  protected buscar(): void {
    const c = this.texto().trim().toUpperCase();
    if (!c) return;
    if (c === this.codigo()) this.consultar(c);
    else this.router.navigate(['/seguimiento', c]);
  }

  private consultar(codigo: string): void {
    this.cargando.set(true);
    this.error.set(null);
    this.resultado.set(null);
    this.api.seguimiento(codigo).subscribe({
      next: (r) => { this.resultado.set(r); this.cargando.set(false); },
      error: (e) => { this.error.set(mensajeError(e, 'No se encontró un reporte con ese código')); this.cargando.set(false); },
    });
  }
}
