import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { SelectButton } from 'primeng/selectbutton';
import { TableModule } from 'primeng/table';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { mensajeError } from '../core/errores';
import { Multa, Suspension } from '../core/models';
import { EstadoTag } from '../shared/estado-tag';

/** RF14 multas y RF15 suspensiones. Se registran desde el detalle de cada reporte. */
@Component({
  selector: 'app-sanciones',
  imports: [FormsModule, DatePipe, CurrencyPipe, RouterLink, EstadoTag, Button, SelectButton, TableModule,
    Tabs, TabList, Tab, TabPanels, TabPanel, ToggleSwitch],
  template: `
    <div class="container">
      <div class="page-head">
        <div>
          <h1>Gestión de sanciones</h1>
          <p class="muted">Las multas y suspensiones se registran desde el detalle de cada reporte.</p>
        </div>
      </div>

      <p-tabs value="multas">
        <p-tablist>
          <p-tab value="multas"><i class="pi pi-money-bill"></i> Multas</p-tab>
          <p-tab value="suspensiones"><i class="pi pi-ban"></i> Suspensiones</p-tab>
        </p-tablist>
        <p-tabpanels>
          <p-tabpanel value="multas">
            <div class="grid grid-3 mb">
              <div class="card kpi"><span class="kpi-label">Pendientes</span><span class="kpi-value">{{ resumen().pendientes }}</span>
                <span class="kpi-sub">{{ resumen().montoPendiente | currency: 'PEN' : 'S/ ' }}</span></div>
              <div class="card kpi"><span class="kpi-label">Pagadas</span><span class="kpi-value">{{ resumen().pagadas }}</span>
                <span class="kpi-sub">{{ resumen().montoPagado | currency: 'PEN' : 'S/ ' }}</span></div>
              <div class="card kpi"><span class="kpi-label">Anuladas</span><span class="kpi-value">{{ resumen().anuladas }}</span></div>
            </div>
            <div class="card">
              <div class="card-title">
                <h3>Multas</h3>
                <p-selectbutton [options]="opcionesEstado" optionLabel="label" optionValue="value" [ngModel]="filtroEstado()"
                                (ngModelChange)="filtroEstado.set($event)" [allowEmpty]="false" size="small" />
              </div>
              <p-table [value]="multasFiltradas()" [paginator]="multasFiltradas().length > 15" [rows]="15" [rowHover]="true"
                       styleClass="tabla-movil" size="small" dataKey="id">
                <ng-template #header>
                  <tr><th pSortableColumn="fechaEmision">Fecha</th><th>Reporte</th><th pSortableColumn="empresa">Empresa</th><th>Motivo</th>
                    <th pSortableColumn="monto" class="right">Monto</th><th>Estado</th>@if (puedeEditar()) {<th></th>}</tr>
                </ng-template>
                <ng-template #body let-m>
                  <tr>
                    <td data-label="Fecha" class="nowrap">{{ m.fechaEmision | date: 'dd/MM/yyyy' }}</td>
                    <td data-label="Reporte"><a [routerLink]="['/reportes', m.idReporte]" class="mono">{{ m.codigoSeguimiento ?? '#' + m.idReporte }}</a></td>
                    <td data-label="Empresa">{{ m.empresa }}</td>
                    <td data-label="Motivo">{{ m.motivo }}</td>
                    <td data-label="Monto" class="right num nowrap">{{ m.monto | currency: 'PEN' : 'S/ ' }}</td>
                    <td data-label="Estado"><app-estado [estado]="m.estado" /></td>
                    @if (puedeEditar()) {
                      <td class="nowrap acciones">
                        @if (m.estado === 'PENDIENTE') {
                          <p-button label="Pagada" icon="pi pi-check" size="small" [text]="true" severity="success" (onClick)="estadoMulta(m, 'PAGADA')" />
                          <p-button label="Anular" icon="pi pi-times" size="small" [text]="true" severity="danger" (onClick)="estadoMulta(m, 'ANULADA')" />
                        }
                      </td>
                    }
                  </tr>
                </ng-template>
                <ng-template #emptymessage><tr><td colspan="7" class="empty">No hay multas.</td></tr></ng-template>
              </p-table>
            </div>
          </p-tabpanel>

          <p-tabpanel value="suspensiones">
            <div class="card">
              <div class="card-title">
                <h3>Suspensiones de acceso</h3>
                <label class="row small"><p-toggleswitch [ngModel]="soloActivas()" (ngModelChange)="soloActivas.set($event)" /> Solo activas</label>
              </div>
              <p-table [value]="suspensionesFiltradas()" [paginator]="suspensionesFiltradas().length > 15" [rows]="15" [rowHover]="true"
                       styleClass="tabla-movil" size="small" dataKey="id">
                <ng-template #header>
                  <tr><th>Sujeto</th><th>Reporte</th><th>Motivo</th><th>Inicio</th><th>Fin</th><th>Estado</th>@if (puedeEditar()) {<th></th>}</tr>
                </ng-template>
                <ng-template #body let-s>
                  <tr>
                    <td data-label="Sujeto">{{ s.empresa ?? s.usuario }}<div class="small muted">{{ s.empresa ? 'Empresa' : 'Persona' }}</div></td>
                    <td data-label="Reporte"><a [routerLink]="['/reportes', s.idReporte]" class="mono">{{ s.codigoSeguimiento ?? '#' + s.idReporte }}</a></td>
                    <td data-label="Motivo">{{ s.motivo }}</td>
                    <td data-label="Inicio" class="nowrap">{{ s.fechaInicio | date: 'dd/MM/yyyy' }}</td>
                    <td data-label="Fin" class="nowrap">{{ s.fechaFin ? (s.fechaFin | date: 'dd/MM/yyyy') : 'Indefinida' }}</td>
                    <td data-label="Estado"><span class="estado-susp" [class.activa]="s.activo"><i [class]="s.activo ? 'pi pi-ban' : 'pi pi-check-circle'"></i> {{ s.activo ? 'Activa' : 'Finalizada' }}</span></td>
                    @if (puedeEditar()) {
                      <td>@if (s.activo) { <p-button label="Finalizar" size="small" [text]="true" (onClick)="finalizar(s)" /> }</td>
                    }
                  </tr>
                </ng-template>
                <ng-template #emptymessage><tr><td colspan="7" class="empty">No hay suspensiones.</td></tr></ng-template>
              </p-table>
            </div>
          </p-tabpanel>
        </p-tabpanels>
      </p-tabs>
    </div>
  `,
  styles: [`
    .mb { margin-bottom: 1rem; }
    .right { text-align: right !important; }
    .estado-susp { font-weight: 600; font-size: .85rem; color: var(--app-muted); }
    .estado-susp.activa { color: var(--p-red-500); }
    .acciones { white-space: nowrap; }
    :host ::ng-deep .p-tabpanels { padding: 1rem 0 0; background: transparent; }
    :host ::ng-deep .p-tab .pi { margin-right: .35rem; }
  `],
})
export class SancionesPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(MessageService);
  private readonly confirm = inject(ConfirmationService);
  protected readonly multas = signal<Multa[]>([]);
  protected readonly suspensiones = signal<Suspension[]>([]);
  protected readonly filtroEstado = signal('');
  protected readonly soloActivas = signal(false);
  protected readonly puedeEditar = computed(() => this.auth.tieneRol('SSOMA', 'ADMINISTRADOR'));
  protected readonly opcionesEstado = [
    { label: 'Todas', value: '' }, { label: 'Pendientes', value: 'PENDIENTE' },
    { label: 'Pagadas', value: 'PAGADA' }, { label: 'Anuladas', value: 'ANULADA' },
  ];

  protected readonly multasFiltradas = computed(() =>
    this.multas().filter((m) => !this.filtroEstado() || m.estado === this.filtroEstado()));
  protected readonly suspensionesFiltradas = computed(() =>
    this.suspensiones().filter((s) => !this.soloActivas() || s.activo));
  protected readonly resumen = computed(() => {
    const ms = this.multas();
    const suma = (e: string) => ms.filter((m) => m.estado === e).reduce((a, m) => a + Number(m.monto), 0);
    return {
      pendientes: ms.filter((m) => m.estado === 'PENDIENTE').length,
      pagadas: ms.filter((m) => m.estado === 'PAGADA').length,
      anuladas: ms.filter((m) => m.estado === 'ANULADA').length,
      montoPendiente: suma('PENDIENTE'),
      montoPagado: suma('PAGADA'),
    };
  });

  ngOnInit(): void {
    this.api.multas().subscribe({ next: (m) => this.multas.set(m), error: (e) => this.error(e) });
    this.api.suspensiones().subscribe({ next: (s) => this.suspensiones.set(s), error: (e) => this.error(e) });
  }

  private error(e: unknown): void {
    this.toast.add({ severity: 'error', summary: 'Error', detail: mensajeError(e) });
  }

  protected estadoMulta(m: Multa, estado: 'PAGADA' | 'ANULADA'): void {
    this.confirm.confirm({
      header: estado === 'PAGADA' ? 'Marcar como pagada' : 'Anular multa',
      message: `¿Confirmas ${estado === 'PAGADA' ? 'el pago' : 'la anulación'} de la multa a ${m.empresa}?`,
      icon: 'pi pi-exclamation-triangle', acceptLabel: 'Confirmar', rejectLabel: 'Cancelar',
      accept: () => this.api.cambiarEstadoMulta(m.id, estado).subscribe({
        next: (n) => { this.multas.update((l) => l.map((x) => (x.id === n.id ? n : x))); this.toast.add({ severity: 'success', summary: 'Multa actualizada' }); },
        error: (e) => this.error(e),
      }),
    });
  }

  protected finalizar(s: Suspension): void {
    this.confirm.confirm({
      header: 'Finalizar suspensión', message: `¿Finalizar la suspensión de ${s.empresa ?? s.usuario}?`,
      icon: 'pi pi-exclamation-triangle', acceptLabel: 'Finalizar', rejectLabel: 'Cancelar',
      accept: () => this.api.finalizarSuspension(s.id).subscribe({
        next: (n) => { this.suspensiones.update((l) => l.map((x) => (x.id === n.id ? n : x))); this.toast.add({ severity: 'success', summary: 'Suspensión finalizada' }); },
        error: (e) => this.error(e),
      }),
    });
  }
}
