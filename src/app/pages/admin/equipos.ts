import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { MessageService } from 'primeng/api';
import { ApiService } from '../../core/api.service';
import { mensajeError } from '../../core/errores';
import { EtiquetaPipe } from '../../core/etiquetas';
import { Equipo, Zona } from '../../core/models';
import { EstadoTag } from '../../shared/estado-tag';

interface FormEquipo { id: number | null; idZona: number | null; nombre: string; tipo: string; estadoActual: string; }

@Component({
  selector: 'app-equipos',
  imports: [FormsModule, DatePipe, EtiquetaPipe, EstadoTag, Button, Dialog, InputText, Message, Select, TableModule],
  template: `
    <div class="container">
      <div class="page-head">
        <div><h1>Equipos y estructuras</h1><p class="muted">Grúas, fajas, andamios y demás elementos cuyo estado se reporta.</p></div>
        <p-button label="Nuevo" icon="pi pi-plus" (onClick)="nuevo()" />
      </div>
      <div class="card tabla-card">
        <div class="card-title pad">
          <h3>{{ equipos().length }} registros</h3>
          <p-select [options]="zonas()" optionLabel="nombre" optionValue="id" [ngModel]="filtroZona()" (ngModelChange)="filtrar($event)"
                    [showClear]="true" placeholder="Todas las zonas" appendTo="body" />
        </div>
        <p-table [value]="equipos()" [rowHover]="true" styleClass="tabla-movil" size="small" dataKey="id"
                 [paginator]="equipos().length > 20" [rows]="20">
          <ng-template #header><tr><th pSortableColumn="nombre">Nombre</th><th>Tipo</th><th pSortableColumn="zona">Zona</th><th>Estado</th><th>Registro</th><th></th></tr></ng-template>
          <ng-template #body let-e>
            <tr>
              <td data-label="Nombre"><strong>{{ e.nombre }}</strong></td>
              <td data-label="Tipo">{{ e.tipo | etiqueta }}</td>
              <td data-label="Zona">{{ e.zona }}</td>
              <td data-label="Estado"><app-estado [estado]="e.estadoActual" /></td>
              <td data-label="Registro">{{ e.fechaRegistro | date: 'dd/MM/yyyy' }}</td>
              <td><p-button icon="pi pi-pencil" size="small" [text]="true" ariaLabel="Editar" (onClick)="editar(e)" /></td>
            </tr>
          </ng-template>
          <ng-template #emptymessage><tr><td colspan="6" class="empty">No hay equipos registrados.</td></tr></ng-template>
        </p-table>
      </div>
    </div>

    <p-dialog [header]="form()?.id ? 'Editar equipo / estructura' : 'Nuevo equipo / estructura'" [visible]="!!form()"
              (visibleChange)="!$event && form.set(null)" [modal]="true" [draggable]="false" [style]="{ width: 'min(94vw, 520px)' }">
      @if (form(); as f) {
        <form class="stack" (ngSubmit)="guardar(f)">
          @if (errorForm()) { <p-message severity="error">{{ errorForm() }}</p-message> }
          <div class="field"><label for="e-n">Nombre *</label><input id="e-n" pInputText name="nombre" [(ngModel)]="f.nombre" maxlength="150" /></div>
          <div class="form-grid">
            <div class="field"><label for="e-z">Zona *</label>
              <p-select inputId="e-z" name="zona" [options]="zonas()" optionLabel="nombre" optionValue="id" [(ngModel)]="f.idZona" placeholder="Selecciona…" appendTo="body" /></div>
            <div class="field"><label for="e-t">Tipo *</label>
              <p-select inputId="e-t" name="tipo" [options]="tipos" optionLabel="label" optionValue="value" [(ngModel)]="f.tipo" appendTo="body" /></div>
          </div>
          <div class="field"><label for="e-s">Estado actual</label>
            <p-select inputId="e-s" name="estado" [options]="estados" optionLabel="label" optionValue="value" [(ngModel)]="f.estadoActual" appendTo="body" /></div>
        </form>
      }
      <ng-template #footer>
        <p-button label="Cancelar" [text]="true" severity="secondary" (onClick)="form.set(null)" />
        <p-button label="Guardar" icon="pi pi-check" [loading]="guardando()" [disabled]="!form()?.nombre?.trim() || !form()?.idZona" (onClick)="guardar(form()!)" />
      </ng-template>
    </p-dialog>
  `,
  styles: [`.tabla-card { padding: .5rem; } .pad { padding: .5rem .5rem 0; }`],
})
export class EquiposPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(MessageService);
  protected readonly tipos = [{ label: 'Equipo', value: 'EQUIPO' }, { label: 'Estructura', value: 'ESTRUCTURA' }];
  protected readonly estados = [
    { label: 'Operativo', value: 'OPERATIVO' }, { label: 'En mantenimiento', value: 'EN_MANTENIMIENTO' },
    { label: 'Fuera de servicio', value: 'FUERA_DE_SERVICIO' },
  ];
  protected readonly equipos = signal<Equipo[]>([]);
  protected readonly zonas = signal<Zona[]>([]);
  protected readonly filtroZona = signal<number | null>(null);
  protected readonly form = signal<FormEquipo | null>(null);
  protected readonly guardando = signal(false);
  protected readonly errorForm = signal<string | null>(null);

  ngOnInit(): void {
    this.api.zonas().subscribe({ next: (z) => this.zonas.set(z), error: (e) => this.error(e) });
    this.cargar();
  }

  private error(e: unknown): void { this.toast.add({ severity: 'error', summary: 'Error', detail: mensajeError(e) }); }

  private cargar(): void {
    this.api.equipos(this.filtroZona()).subscribe({ next: (e) => this.equipos.set(e), error: (e) => this.error(e) });
  }

  protected filtrar(id: number | null): void { this.filtroZona.set(id); this.cargar(); }

  protected nuevo(): void {
    this.errorForm.set(null);
    this.form.set({ id: null, idZona: this.filtroZona(), nombre: '', tipo: 'EQUIPO', estadoActual: 'OPERATIVO' });
  }

  protected editar(e: Equipo): void {
    this.errorForm.set(null);
    this.form.set({ id: e.id, idZona: e.idZona, nombre: e.nombre, tipo: e.tipo, estadoActual: e.estadoActual });
  }

  protected guardar(f: FormEquipo): void {
    if (!f.nombre.trim() || !f.idZona || this.guardando()) return;
    this.guardando.set(true);
    this.api.guardarEquipo(f.id, { idZona: f.idZona, nombre: f.nombre, tipo: f.tipo, estadoActual: f.estadoActual }).subscribe({
      next: () => { this.guardando.set(false); this.form.set(null); this.toast.add({ severity: 'success', summary: 'Guardado' }); this.cargar(); },
      error: (e) => { this.errorForm.set(mensajeError(e)); this.guardando.set(false); },
    });
  }
}
