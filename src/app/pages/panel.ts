import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Button } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { SelectButton } from 'primeng/selectbutton';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { Tooltip } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { mensajeError } from '../core/errores';
import { etiqueta, EtiquetaPipe } from '../core/etiquetas';
import { Catalogos, ReporteResumen } from '../core/models';
import { EstadoTag } from '../shared/estado-tag';

interface Opcion { label: string; value: string | number | null; }

function isoFecha(d: Date | null): string {
  if (!d) return '';
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/** RF07: panel SSOMA con todos los reportes, filtros y acceso a la gestion. */
@Component({
  selector: 'app-panel',
  imports: [FormsModule, DatePipe, EtiquetaPipe, EstadoTag, Button, DatePicker, IconField, InputIcon, InputText, Select,
    SelectButton, TableModule, Tooltip],
  template: `
    <div class="container">
      <div class="page-head">
        <div>
          <h1>Panel SSOMA</h1>
          <p class="muted">Todos los reportes registrados. Selecciona uno para gestionarlo.</p>
        </div>
        <p-button label="Exportar CSV" icon="pi pi-download" [outlined]="true" [loading]="exportando()" (onClick)="exportar()" />
      </div>

      <div class="card">
        <p-selectbutton [options]="opcionesEstado()" [ngModel]="idEstado()" (ngModelChange)="setEstado($event)"
                        optionLabel="label" optionValue="value" [allowEmpty]="false" styleClass="estados" />

        <form class="filters" (ngSubmit)="buscar()">
          <div class="field">
            <label for="f-texto">Buscar</label>
            <p-iconfield>
              <p-inputicon styleClass="pi pi-search" />
              <input id="f-texto" pInputText name="texto" [(ngModel)]="texto" placeholder="Código o descripción" class="w-full" />
            </p-iconfield>
          </div>
          <div class="field">
            <label for="f-tipo">Tipo</label>
            <p-select inputId="f-tipo" name="tipo" [options]="opcionesTipo()" optionLabel="label" optionValue="value"
                      [(ngModel)]="idTipo" [showClear]="true" placeholder="Todos" appendTo="body" />
          </div>
          <div class="field">
            <label for="f-zona">Zona</label>
            <p-select inputId="f-zona" name="zona" [options]="catalogos()?.zonas ?? []" optionLabel="nombre" optionValue="id"
                      [(ngModel)]="idZona" [showClear]="true" placeholder="Todas" appendTo="body" />
          </div>
          <div class="field">
            <label for="f-emp">Empresa</label>
            <p-select inputId="f-emp" name="empresa" [options]="catalogos()?.empresas ?? []" optionLabel="nombre" optionValue="id"
                      [(ngModel)]="idEmpresa" [showClear]="true" [filter]="true" placeholder="Todas" appendTo="body" />
          </div>
          <div class="field">
            <label for="f-rep">Reportante</label>
            <p-select inputId="f-rep" name="reportante" [options]="opcionesReportante" optionLabel="label" optionValue="value"
                      [(ngModel)]="reportante" [showClear]="true" placeholder="Todos" appendTo="body" />
          </div>
          <div class="field">
            <label for="f-desde">Desde</label>
            <p-datepicker inputId="f-desde" name="desde" [(ngModel)]="desde" dateFormat="dd/mm/yy" [showIcon]="true"
                          [showButtonBar]="true" appendTo="body" />
          </div>
          <div class="field">
            <label for="f-hasta">Hasta</label>
            <p-datepicker inputId="f-hasta" name="hasta" [(ngModel)]="hasta" dateFormat="dd/mm/yy" [showIcon]="true"
                          [showButtonBar]="true" appendTo="body" />
          </div>
          <div class="row">
            <p-button type="button" label="Limpiar" [text]="true" severity="secondary" (onClick)="limpiar()" />
            <p-button type="submit" label="Filtrar" icon="pi pi-filter" />
          </div>
        </form>
      </div>

      <div class="card tabla-card">
        <p-table [value]="filas()" [lazy]="true" (onLazyLoad)="onLazy($event)" [paginator]="true" [rows]="tamanio"
                 [totalRecords]="total()" [first]="first()" [loading]="cargando()" [rowHover]="true" dataKey="id"
                 [showCurrentPageReport]="true" currentPageReportTemplate="{first}–{last} de {totalRecords}"
                 styleClass="tabla-movil" size="small">
          <ng-template #header>
            <tr>
              <th>Código</th><th>Fecha</th><th>Tipo</th><th>Zona</th><th>Empresa</th><th>Descripción</th><th>Reportante</th><th>Estado</th>
            </tr>
          </ng-template>
          <ng-template #body let-r>
            <tr class="clickable" (click)="abrir(r.id)" tabindex="0" (keydown.enter)="abrir(r.id)">
              <td data-label="Código" class="mono nowrap">{{ r.codigoSeguimiento ?? '#' + r.id }}</td>
              <td data-label="Fecha" class="nowrap">{{ r.fechaReporte | date: 'dd/MM/yy HH:mm' }}</td>
              <td data-label="Tipo">{{ r.tipo | etiqueta }}</td>
              <td data-label="Zona">{{ r.zona }}@if (r.equipo) {<div class="small muted">{{ r.equipo }}</div>}</td>
              <td data-label="Empresa">{{ r.empresa ?? '—' }}</td>
              <td data-label="Descripción"><span class="desc-cell">{{ r.descripcion }}</span></td>
              <td data-label="Reportante" class="nowrap">
                @if (r.estadoDni) {
                  <span class="dni-chip" [pTooltip]="'DNI ' + (r.estadoDni | etiqueta)"><i class="pi pi-id-card"></i> Con DNI</span>
                } @else { <span class="muted"><i class="pi pi-eye-slash"></i> Anónimo</span> }
              </td>
              <td data-label="Estado"><app-estado [estado]="r.estado.nombre" /></td>
            </tr>
          </ng-template>
          <ng-template #emptymessage>
            <tr><td colspan="8" class="empty">No hay reportes con los filtros seleccionados.</td></tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  styles: [`
    :host ::ng-deep .estados { flex-wrap: wrap; margin-bottom: 1rem; }
    .tabla-card { margin-top: 1rem; padding: .5rem; }
    .dni-chip { display: inline-flex; align-items: center; gap: .3rem; font-size: .8rem; font-weight: 600; color: var(--p-primary-color); }
  `],
})
export class PanelPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(MessageService);
  protected readonly auth = inject(AuthService);

  protected readonly tamanio = 20;
  protected readonly catalogos = signal<Catalogos | null>(null);
  protected readonly opcionesEstado = signal<Opcion[]>([{ label: 'Todos', value: null }]);
  protected readonly opcionesTipo = signal<Opcion[]>([]);
  protected readonly opcionesReportante: Opcion[] = [
    { label: 'Anónimos', value: 'ANONIMO' },
    { label: 'Con DNI (todos)', value: 'DNI' },
    { label: 'DNI pendiente de validar', value: 'PENDIENTE' },
    { label: 'DNI validado', value: 'VALIDADO' },
    { label: 'DNI rechazado', value: 'RECHAZADO' },
  ];

  // Filtros (se aplican al pulsar "Filtrar")
  protected readonly idEstado = signal<number | null>(null);
  protected texto = '';
  protected idTipo: number | null = null;
  protected idZona: number | null = null;
  protected idEmpresa: number | null = null;
  protected reportante: string | null = null;
  protected desde: Date | null = null;
  protected hasta: Date | null = null;

  protected readonly filas = signal<ReporteResumen[]>([]);
  protected readonly total = signal(0);
  protected readonly first = signal(0);
  protected readonly cargando = signal(false);
  protected readonly exportando = signal(false);

  ngOnInit(): void {
    this.api.catalogos().subscribe({
      next: (c) => {
        this.catalogos.set(c);
        this.opcionesEstado.set([{ label: 'Todos', value: null }, ...c.estados.map((e) => ({ label: etiqueta(e.nombre), value: e.id }))]);
        this.opcionesTipo.set(c.tipos.map((t) => ({ label: etiqueta(t.nombre), value: t.id })));
      },
      error: (e) => this.toast.add({ severity: 'error', summary: 'Error', detail: mensajeError(e) }),
    });
  }

  private params(pagina: number, tamanio = this.tamanio): Record<string, unknown> {
    const rep = this.reportante;
    return {
      idEstado: this.idEstado(), idTipo: this.idTipo, idZona: this.idZona, idEmpresa: this.idEmpresa,
      texto: this.texto.trim(), desde: isoFecha(this.desde), hasta: isoFecha(this.hasta),
      anonimo: rep === 'ANONIMO' ? true : rep === 'DNI' ? false : null,
      estadoDni: rep && !['ANONIMO', 'DNI'].includes(rep) ? rep : null,
      pagina, tamanio,
    };
  }

  protected onLazy(ev: TableLazyLoadEvent): void {
    const first = ev.first ?? 0;
    this.cargar(Math.floor(first / this.tamanio));
  }

  private cargar(pagina: number): void {
    this.cargando.set(true);
    this.api.reportes(this.params(pagina)).subscribe({
      next: (p) => {
        this.filas.set(p.contenido);
        this.total.set(p.totalElementos);
        this.first.set(p.pagina * this.tamanio);
        this.cargando.set(false);
      },
      error: (e) => {
        this.cargando.set(false);
        this.toast.add({ severity: 'error', summary: 'No se pudo cargar', detail: mensajeError(e) });
      },
    });
  }

  protected buscar(): void { this.cargar(0); }

  protected setEstado(id: number | null): void {
    this.idEstado.set(id);
    this.cargar(0);
  }

  protected limpiar(): void {
    this.texto = '';
    this.idTipo = this.idZona = this.idEmpresa = null;
    this.reportante = null;
    this.desde = this.hasta = null;
    this.idEstado.set(null);
    this.cargar(0);
  }

  protected abrir(id: number): void { this.router.navigate(['/reportes', id]); }

  /** Exporta todos los reportes que cumplen los filtros actuales. */
  protected async exportar(): Promise<void> {
    this.exportando.set(true);
    try {
      const filas: ReporteResumen[] = [];
      let n = 0;
      let total = 1;
      while (n < total && n < 50) {
        const p = await firstValueFrom(this.api.reportes(this.params(n, 100)));
        filas.push(...p.contenido);
        total = p.totalPaginas;
        n++;
      }
      // Neutraliza formulas al abrir el CSV en Excel (inyeccion CSV)
      const esc = (v: unknown) => {
        let s = String(v ?? '');
        if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
        return `"${s.replace(/"/g, '""')}"`;
      };
      const cab = ['Codigo', 'Fecha', 'Tipo', 'Zona', 'Equipo', 'Empresa', 'Reportante', 'Estado', 'FechaCierre', 'Descripcion'];
      const lineas = filas.map((r) => [
        r.codigoSeguimiento ?? r.id, new Date(r.fechaReporte).toLocaleString('es-PE'), etiqueta(r.tipo), r.zona,
        r.equipo, r.empresa, r.estadoDni ? 'Con DNI (' + etiqueta(r.estadoDni) + ')' : 'Anonimo', etiqueta(r.estado.nombre),
        r.fechaCierre ? new Date(r.fechaCierre).toLocaleString('es-PE') : '', r.descripcion,
      ].map(esc).join(';'));
      const blob = new Blob(['﻿' + [cab.join(';'), ...lineas].join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `simap-reportes-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) {
      this.toast.add({ severity: 'error', summary: 'No se pudo exportar', detail: mensajeError(e) });
    } finally {
      this.exportando.set(false);
    }
  }
}
