import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { MessageService } from 'primeng/api';
import { ApiService } from '../../core/api.service';
import { mensajeError } from '../../core/errores';
import { EtiquetaPipe } from '../../core/etiquetas';
import { Empresa } from '../../core/models';

interface FormEmpresa { id: number | null; razonSocial: string; ruc: string; tipo: string; contacto: string; telefono: string; activo: boolean; }

@Component({
  selector: 'app-empresas',
  imports: [FormsModule, EtiquetaPipe, Button, Dialog, IconField, InputIcon, InputText, Message, Select, TableModule, Tag, ToggleSwitch],
  template: `
    <div class="container">
      <div class="page-head">
        <div><h1>Empresas</h1><p class="muted">Operadores, logísticas y terceras. Se usan para medir reincidencias y aplicar sanciones.</p></div>
        <p-button label="Nueva empresa" icon="pi pi-plus" (onClick)="nuevo()" />
      </div>
      <div class="card tabla-card">
        <p-table #tabla [value]="empresas()" [rowHover]="true" styleClass="tabla-movil" size="small" dataKey="id"
                 [globalFilterFields]="['razonSocial', 'ruc', 'contacto']" [paginator]="empresas().length > 20" [rows]="20">
          <ng-template #caption>
            <p-iconfield>
              <p-inputicon styleClass="pi pi-search" />
              <input pInputText type="search" placeholder="Buscar por razón social o RUC" (input)="tabla.filterGlobal($any($event.target).value, 'contains')" />
            </p-iconfield>
          </ng-template>
          <ng-template #header><tr><th pSortableColumn="razonSocial">Razón social</th><th>RUC</th><th>Tipo</th><th>Contacto</th><th>Estado</th><th></th></tr></ng-template>
          <ng-template #body let-e>
            <tr>
              <td data-label="Razón social"><strong>{{ e.razonSocial }}</strong></td>
              <td data-label="RUC" class="mono">{{ e.ruc ?? '—' }}</td>
              <td data-label="Tipo">{{ e.tipo | etiqueta }}</td>
              <td data-label="Contacto">{{ e.contacto ?? '—' }}@if (e.telefono) {<div class="small muted">{{ e.telefono }}</div>}</td>
              <td data-label="Estado"><p-tag [value]="e.activo ? 'Activa' : 'Inactiva'" [severity]="e.activo ? 'success' : 'secondary'" [rounded]="true" /></td>
              <td><p-button icon="pi pi-pencil" size="small" [text]="true" ariaLabel="Editar" (onClick)="editar(e)" /></td>
            </tr>
          </ng-template>
          <ng-template #emptymessage><tr><td colspan="6" class="empty">No hay empresas.</td></tr></ng-template>
        </p-table>
      </div>
    </div>

    <p-dialog [header]="form()?.id ? 'Editar empresa' : 'Nueva empresa'" [visible]="!!form()" (visibleChange)="!$event && form.set(null)"
              [modal]="true" [draggable]="false" [style]="{ width: 'min(94vw, 560px)' }">
      @if (form(); as f) {
        <form class="stack" (ngSubmit)="guardar(f)">
          @if (errorForm()) { <p-message severity="error">{{ errorForm() }}</p-message> }
          <div class="field"><label for="p-r">Razón social *</label><input id="p-r" pInputText name="razon" [(ngModel)]="f.razonSocial" maxlength="200" /></div>
          <div class="form-grid">
            <div class="field"><label for="p-ruc">RUC</label>
              <input id="p-ruc" pInputText class="mono" name="ruc" [ngModel]="f.ruc" (ngModelChange)="f.ruc = soloDigitos($event, 11)" maxlength="11" inputmode="numeric" /></div>
            <div class="field"><label for="p-t">Tipo *</label>
              <p-select inputId="p-t" name="tipo" [options]="tipos" optionLabel="label" optionValue="value" [(ngModel)]="f.tipo" appendTo="body" /></div>
            <div class="field"><label for="p-c">Contacto</label><input id="p-c" pInputText name="contacto" [(ngModel)]="f.contacto" maxlength="150" /></div>
            <div class="field"><label for="p-tel">Teléfono</label><input id="p-tel" pInputText name="telefono" [(ngModel)]="f.telefono" maxlength="20" /></div>
          </div>
          <label class="row"><p-toggleswitch name="activo" [(ngModel)]="f.activo" /> Empresa activa</label>
        </form>
      }
      <ng-template #footer>
        <p-button label="Cancelar" [text]="true" severity="secondary" (onClick)="form.set(null)" />
        <p-button label="Guardar" icon="pi pi-check" [loading]="guardando()" [disabled]="!form()?.razonSocial?.trim()" (onClick)="guardar(form()!)" />
      </ng-template>
    </p-dialog>
  `,
  styles: [`.tabla-card { padding: .5rem; }`],
})
export class EmpresasPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(MessageService);
  protected readonly tipos = [
    { label: 'Portuaria', value: 'PORTUARIA' }, { label: 'Logística', value: 'LOGISTICA' },
    { label: 'Tercera', value: 'TERCERA' }, { label: 'Otra', value: 'OTRA' },
  ];
  protected readonly empresas = signal<Empresa[]>([]);
  protected readonly form = signal<FormEmpresa | null>(null);
  protected readonly guardando = signal(false);
  protected readonly errorForm = signal<string | null>(null);

  ngOnInit(): void { this.cargar(); }

  private cargar(): void {
    this.api.empresas().subscribe({
      next: (e) => this.empresas.set(e),
      error: (e) => this.toast.add({ severity: 'error', summary: 'Error', detail: mensajeError(e) }),
    });
  }

  protected soloDigitos(v: string, max: number): string { return (v ?? '').replace(/\D/g, '').slice(0, max); }

  protected nuevo(): void {
    this.errorForm.set(null);
    this.form.set({ id: null, razonSocial: '', ruc: '', tipo: 'TERCERA', contacto: '', telefono: '', activo: true });
  }

  protected editar(e: Empresa): void {
    this.errorForm.set(null);
    this.form.set({ id: e.id, razonSocial: e.razonSocial, ruc: e.ruc ?? '', tipo: e.tipo, contacto: e.contacto ?? '', telefono: e.telefono ?? '', activo: e.activo });
  }

  protected guardar(f: FormEmpresa): void {
    if (!f.razonSocial.trim() || this.guardando()) return;
    this.guardando.set(true);
    const { id, ...body } = f;
    this.api.guardarEmpresa(id, body).subscribe({
      next: () => { this.guardando.set(false); this.form.set(null); this.toast.add({ severity: 'success', summary: 'Empresa guardada' }); this.cargar(); },
      error: (e) => { this.errorForm.set(mensajeError(e)); this.guardando.set(false); },
    });
  }
}
