import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from 'primeng/select';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { MessageService } from 'primeng/api';
import { ApiService } from '../../core/api.service';
import { mensajeError } from '../../core/errores';
import { Auditoria } from '../../core/models';

const TABLAS = ['Reporte', 'EvidenciaReporte', 'Multa', 'Suspension', 'Zona', 'EquipoEstructura', 'Empresa', 'Usuario'];

/** RNF06: trazabilidad de modificaciones. */
@Component({
  selector: 'app-auditoria',
  imports: [FormsModule, DatePipe, Select, TableModule, Tag],
  template: `
    <div class="container">
      <div class="page-head">
        <div><h1>Auditoría</h1><p class="muted">Registro de cambios realizados en el sistema.</p></div>
        <p-select [options]="tablas" [ngModel]="tabla()" (ngModelChange)="cambiarTabla($event)" [showClear]="true"
                  placeholder="Todas las tablas" appendTo="body" />
      </div>
      <div class="card tabla-card">
        <p-table [value]="filas()" [lazy]="true" (onLazyLoad)="onLazy($event)" [paginator]="true" [rows]="30" [first]="first()"
                 [totalRecords]="total()" [loading]="cargando()" styleClass="tabla-movil" size="small" dataKey="id"
                 [showCurrentPageReport]="true" currentPageReportTemplate="{first}–{last} de {totalRecords}">
          <ng-template #header><tr><th>Fecha</th><th>Tabla</th><th>ID</th><th>Acción</th><th>Usuario</th><th>Detalle</th></tr></ng-template>
          <ng-template #body let-a>
            <tr>
              <td data-label="Fecha" class="nowrap">{{ a.fechaHora | date: 'dd/MM/yyyy HH:mm:ss' }}</td>
              <td data-label="Tabla">{{ a.tabla }}</td>
              <td data-label="ID" class="num">{{ a.idRegistro }}</td>
              <td data-label="Acción"><p-tag [value]="a.accion" [severity]="a.accion === 'INSERT' ? 'info' : a.accion === 'DELETE' ? 'danger' : 'warn'" /></td>
              <td data-label="Usuario">{{ a.usuario ?? 'Público / sistema' }}</td>
              <td data-label="Detalle" class="mono small detalle">{{ a.detalle ?? '' }}</td>
            </tr>
          </ng-template>
          <ng-template #emptymessage><tr><td colspan="6" class="empty">Sin registros.</td></tr></ng-template>
        </p-table>
      </div>
    </div>
  `,
  styles: [`.tabla-card { padding: .5rem; } .detalle { max-width: 440px; overflow-wrap: anywhere; color: var(--app-muted); }`],
})
export class AuditoriaPage {
  private readonly api = inject(ApiService);
  private readonly toast = inject(MessageService);
  protected readonly tablas = TABLAS;
  protected readonly tabla = signal<string | null>(null);
  protected readonly filas = signal<Auditoria[]>([]);
  protected readonly total = signal(0);
  protected readonly first = signal(0);
  protected readonly cargando = signal(false);

  protected onLazy(ev: TableLazyLoadEvent): void { this.cargar(Math.floor((ev.first ?? 0) / 30)); }

  protected cambiarTabla(t: string | null): void { this.tabla.set(t); this.cargar(0); }

  private cargar(n: number): void {
    this.cargando.set(true);
    this.api.auditoria(this.tabla() ?? '', n).subscribe({
      next: (p) => { this.filas.set(p.contenido); this.total.set(p.totalElementos); this.first.set(p.pagina * 30); this.cargando.set(false); },
      error: (e) => { this.cargando.set(false); this.toast.add({ severity: 'error', summary: 'Error', detail: mensajeError(e) }); },
    });
  }
}
