import { DatePipe, LowerCasePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { Message } from 'primeng/message';
import { SelectButton } from 'primeng/selectbutton';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { Textarea } from 'primeng/textarea';
import { MessageService } from 'primeng/api';
import { ApiService } from '../../core/api.service';
import { mensajeError } from '../../core/errores';
import { EtiquetaPipe } from '../../core/etiquetas';
import { DniReporte } from '../../core/models';
import { EstadoTag } from '../../shared/estado-tag';

/**
 * Bandeja del Administrador para validar internamente el DNI que dejaron los reportantes
 * (solo quienes aceptaron la politica de tratamiento de datos personales).
 */
@Component({
  selector: 'app-validacion-dni',
  imports: [FormsModule, DatePipe, LowerCasePipe, RouterLink, EtiquetaPipe, EstadoTag, Button, Dialog, Message, SelectButton, TableModule, Textarea],
  template: `
    <div class="container">
      <div class="page-head">
        <div>
          <h1>Validación de DNI</h1>
          <p class="muted">Reportantes que decidieron dejar su DNI y aceptaron la política de datos. Solo visible para el Administrador.</p>
        </div>
      </div>

      <div class="card tabla-card">
        <div class="pad">
          <p-selectbutton [options]="filtros" optionLabel="label" optionValue="value" [ngModel]="estado()"
                          (ngModelChange)="cambiarEstado($event)" [allowEmpty]="false" />
        </div>
        <p-table [value]="filas()" [lazy]="true" (onLazyLoad)="onLazy($event)" [paginator]="true" [rows]="20" [first]="first()"
                 [totalRecords]="total()" [loading]="cargando()" [rowHover]="true" styleClass="tabla-movil" size="small" dataKey="idReporte">
          <ng-template #header>
            <tr><th>Reporte</th><th>Fecha</th><th>Tipo / zona</th><th>DNI</th><th>Consentimiento</th><th>Estado</th><th>Revisión</th><th></th></tr>
          </ng-template>
          <ng-template #body let-d>
            <tr>
              <td data-label="Reporte"><a [routerLink]="['/reportes', d.idReporte]" class="mono">{{ d.codigoSeguimiento ?? '#' + d.idReporte }}</a></td>
              <td data-label="Fecha" class="nowrap">{{ d.fechaReporte | date: 'dd/MM/yy HH:mm' }}</td>
              <td data-label="Tipo / zona">{{ d.tipo | etiqueta }}<div class="small muted">{{ d.zona }}</div></td>
              <td data-label="DNI" class="mono dni">{{ d.dni }}</td>
              <td data-label="Consentimiento" class="small">{{ d.versionPolitica }}<div class="muted">{{ d.fechaAceptaPolitica | date: 'dd/MM/yy HH:mm' }}</div></td>
              <td data-label="Estado"><app-estado [estado]="d.estadoDni" /></td>
              <td data-label="Revisión" class="small">@if (d.validadoPor) { {{ d.validadoPor }}<div class="muted">{{ d.fechaValidacion | date: 'dd/MM/yy HH:mm' }}</div> } @else { — }</td>
              <td class="nowrap">
                <p-button icon="pi pi-check" size="small" [text]="true" severity="success" ariaLabel="Validar" (onClick)="abrir(d, 'VALIDADO')" />
                <p-button icon="pi pi-times" size="small" [text]="true" severity="danger" ariaLabel="Rechazar" (onClick)="abrir(d, 'RECHAZADO')" />
              </td>
            </tr>
          </ng-template>
          <ng-template #emptymessage><tr><td colspan="8" class="empty">No hay DNI {{ estado() ? (estado() | etiqueta | lowercase) + 's' : '' }} por mostrar.</td></tr></ng-template>
        </p-table>
      </div>
    </div>

    <p-dialog [header]="decision() === 'VALIDADO' ? 'Validar DNI' : 'Rechazar DNI'" [visible]="!!seleccion()" (visibleChange)="!$event && seleccion.set(null)"
              [modal]="true" [draggable]="false" [style]="{ width: 'min(94vw, 480px)' }">
      @if (seleccion(); as s) {
        <div class="stack">
          <p>DNI <strong class="mono">{{ s.dni }}</strong> del reporte <strong class="mono">{{ s.codigoSeguimiento }}</strong>.</p>
          <p-message [severity]="decision() === 'VALIDADO' ? 'success' : 'warn'" size="small">
            {{ decision() === 'VALIDADO' ? 'Confirma que el DNI corresponde a una persona válida (p. ej. personal o tercero registrado).' : 'Indica el motivo (DNI inexistente, no corresponde al personal, etc.).' }}
          </p-message>
          <textarea pTextarea rows="3" maxlength="300" [autoResize]="true" placeholder="Observación" [ngModel]="obs()" (ngModelChange)="obs.set($event)"></textarea>
        </div>
      }
      <ng-template #footer>
        <p-button label="Cancelar" [text]="true" severity="secondary" (onClick)="seleccion.set(null)" />
        <p-button [label]="decision() === 'VALIDADO' ? 'Validar' : 'Rechazar'" [severity]="decision() === 'VALIDADO' ? 'success' : 'danger'"
                  icon="pi pi-shield" [loading]="guardando()" (onClick)="guardar()" />
      </ng-template>
    </p-dialog>
  `,
  styles: [`.tabla-card { padding: .5rem; } .pad { padding: .5rem .5rem 1rem; } .dni { letter-spacing: .08em; font-weight: 600; }`],
})
export class ValidacionDniPage {
  private readonly api = inject(ApiService);
  private readonly toast = inject(MessageService);
  protected readonly filtros = [
    { label: 'Pendientes', value: 'PENDIENTE' }, { label: 'Validados', value: 'VALIDADO' },
    { label: 'Rechazados', value: 'RECHAZADO' }, { label: 'Todos', value: '' },
  ];
  protected readonly estado = signal('PENDIENTE');
  protected readonly filas = signal<DniReporte[]>([]);
  protected readonly total = signal(0);
  protected readonly first = signal(0);
  protected readonly cargando = signal(false);
  protected readonly seleccion = signal<DniReporte | null>(null);
  protected readonly decision = signal<'VALIDADO' | 'RECHAZADO'>('VALIDADO');
  protected readonly obs = signal('');
  protected readonly guardando = signal(false);

  protected onLazy(ev: TableLazyLoadEvent): void { this.cargar(Math.floor((ev.first ?? 0) / 20)); }

  protected cambiarEstado(e: string): void { this.estado.set(e); this.cargar(0); }

  private cargar(n: number): void {
    this.cargando.set(true);
    this.api.bandejaDni(this.estado(), n).subscribe({
      next: (p) => { this.filas.set(p.contenido); this.total.set(p.totalElementos); this.first.set(p.pagina * 20); this.cargando.set(false); },
      error: (e) => { this.cargando.set(false); this.toast.add({ severity: 'error', summary: 'Error', detail: mensajeError(e) }); },
    });
  }

  protected abrir(d: DniReporte, decision: 'VALIDADO' | 'RECHAZADO'): void {
    this.decision.set(decision);
    this.obs.set(d.observacion ?? '');
    this.seleccion.set(d);
  }

  protected guardar(): void {
    const s = this.seleccion();
    if (!s || this.guardando()) return;
    this.guardando.set(true);
    this.api.validarDni(s.idReporte, this.decision(), this.obs().trim()).subscribe({
      next: () => {
        this.guardando.set(false);
        this.seleccion.set(null);
        this.toast.add({ severity: 'success', summary: this.decision() === 'VALIDADO' ? 'DNI validado' : 'DNI rechazado' });
        this.cargar(Math.floor(this.first() / 20));
      },
      error: (e) => { this.guardando.set(false); this.toast.add({ severity: 'error', summary: 'Error', detail: mensajeError(e) }); },
    });
  }
}
