import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Password } from 'primeng/password';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { MessageService } from 'primeng/api';
import { ApiService } from '../../core/api.service';
import { mensajeError } from '../../core/errores';
import { Rol, Usuario } from '../../core/models';

interface FormUsuario {
  id: number | null; idRol: number | null; nombres: string; apellidos: string; email: string;
  password: string; telefono: string; activo: boolean;
}

@Component({
  selector: 'app-usuarios',
  imports: [FormsModule, DatePipe, Button, Dialog, InputText, Message, Password, Select, TableModule, Tag, ToggleSwitch],
  template: `
    <div class="container">
      <div class="page-head">
        <div><h1>Usuarios</h1><p class="muted">Cuentas internas: SSOMA, supervisores, gerencia, operativos y administradores.</p></div>
        <p-button label="Nuevo usuario" icon="pi pi-user-plus" (onClick)="nuevo()" />
      </div>
      <div class="card tabla-card">
        <p-table [value]="usuarios()" [rowHover]="true" styleClass="tabla-movil" size="small" dataKey="id"
                 [paginator]="usuarios().length > 20" [rows]="20">
          <ng-template #header><tr><th pSortableColumn="apellidos">Nombre</th><th>Correo</th><th pSortableColumn="rol">Rol</th><th>Teléfono</th><th>Estado</th><th>Creado</th><th></th></tr></ng-template>
          <ng-template #body let-u>
            <tr>
              <td data-label="Nombre"><strong>{{ u.apellidos }}, {{ u.nombres }}</strong></td>
              <td data-label="Correo">{{ u.email }}</td>
              <td data-label="Rol"><p-tag [value]="u.rol" severity="secondary" /></td>
              <td data-label="Teléfono">{{ u.telefono ?? '—' }}</td>
              <td data-label="Estado"><p-tag [value]="u.activo ? 'Activo' : 'Inactivo'" [severity]="u.activo ? 'success' : 'secondary'" [rounded]="true" /></td>
              <td data-label="Creado">{{ u.fechaCreacion | date: 'dd/MM/yyyy' }}</td>
              <td><p-button icon="pi pi-pencil" size="small" [text]="true" ariaLabel="Editar" (onClick)="editar(u)" /></td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>

    <p-dialog [header]="form()?.id ? 'Editar usuario' : 'Nuevo usuario'" [visible]="!!form()" (visibleChange)="!$event && form.set(null)"
              [modal]="true" [draggable]="false" [style]="{ width: 'min(94vw, 600px)' }">
      @if (form(); as f) {
        <form class="stack" (ngSubmit)="guardar(f)" autocomplete="off">
          @if (errorForm()) { <p-message severity="error">{{ errorForm() }}</p-message> }
          <div class="form-grid">
            <div class="field"><label for="u-n">Nombres *</label><input id="u-n" pInputText name="nombres" [(ngModel)]="f.nombres" maxlength="100" /></div>
            <div class="field"><label for="u-a">Apellidos *</label><input id="u-a" pInputText name="apellidos" [(ngModel)]="f.apellidos" maxlength="100" /></div>
            <div class="field"><label for="u-e">Correo *</label><input id="u-e" pInputText type="email" name="email" [(ngModel)]="f.email" maxlength="150" /></div>
            <div class="field"><label for="u-t">Teléfono</label><input id="u-t" pInputText name="telefono" [(ngModel)]="f.telefono" maxlength="20" /></div>
            <div class="field"><label for="u-r">Rol *</label>
              <p-select inputId="u-r" name="rol" [options]="roles()" optionLabel="nombre" optionValue="id" [(ngModel)]="f.idRol" placeholder="Selecciona…" appendTo="body" /></div>
            <div class="field"><label for="u-p">{{ f.id ? 'Nueva contraseña' : 'Contraseña *' }}</label>
              <p-password inputId="u-p" name="password" [(ngModel)]="f.password" [toggleMask]="true" autocomplete="new-password"
                          [placeholder]="f.id ? 'Vacío = no cambia' : 'Mín. 8, letras y números'" appendTo="body"
                          promptLabel="Ingrese una contraseña" weakLabel="Débil" mediumLabel="Media" strongLabel="Fuerte" /></div>
          </div>
          <label class="row"><p-toggleswitch name="activo" [(ngModel)]="f.activo" /> Usuario activo</label>
        </form>
      }
      <ng-template #footer>
        <p-button label="Cancelar" [text]="true" severity="secondary" (onClick)="form.set(null)" />
        <p-button label="Guardar" icon="pi pi-check" [loading]="guardando()" [disabled]="!valido()" (onClick)="guardar(form()!)" />
      </ng-template>
    </p-dialog>
  `,
  styles: [`.tabla-card { padding: .5rem; }`],
})
export class UsuariosPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(MessageService);
  protected readonly usuarios = signal<Usuario[]>([]);
  protected readonly roles = signal<Rol[]>([]);
  protected readonly form = signal<FormUsuario | null>(null);
  protected readonly guardando = signal(false);
  protected readonly errorForm = signal<string | null>(null);

  ngOnInit(): void {
    this.api.roles().subscribe({ next: (r) => this.roles.set(r) });
    this.cargar();
  }

  private cargar(): void {
    this.api.usuarios().subscribe({
      next: (u) => this.usuarios.set(u),
      error: (e) => this.toast.add({ severity: 'error', summary: 'Error', detail: mensajeError(e) }),
    });
  }

  protected valido(): boolean {
    const f = this.form();
    return !!f && !!f.nombres.trim() && !!f.apellidos.trim() && !!f.email.trim() && !!f.idRol && (!!f.id || f.password.length >= 8);
  }

  protected nuevo(): void {
    this.errorForm.set(null);
    this.form.set({ id: null, idRol: null, nombres: '', apellidos: '', email: '', password: '', telefono: '', activo: true });
  }

  protected editar(u: Usuario): void {
    this.errorForm.set(null);
    this.form.set({ id: u.id, idRol: u.idRol, nombres: u.nombres, apellidos: u.apellidos, email: u.email, password: '', telefono: u.telefono ?? '', activo: u.activo });
  }

  protected guardar(f: FormUsuario): void {
    if (!this.valido() || this.guardando()) return;
    this.guardando.set(true);
    const { id, ...body } = f;
    this.api.guardarUsuario(id, body).subscribe({
      next: () => { this.guardando.set(false); this.form.set(null); this.toast.add({ severity: 'success', summary: 'Usuario guardado' }); this.cargar(); },
      error: (e) => { this.errorForm.set(mensajeError(e)); this.guardando.set(false); },
    });
  }
}
