import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { Message } from 'primeng/message';
import { Password } from 'primeng/password';
import { MessageService } from 'primeng/api';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { mensajeError } from '../core/errores';

@Component({
  selector: 'app-cuenta',
  imports: [FormsModule, Button, Message, Password],
  template: `
    <div class="container narrow">
      <div class="page-head"><div><h1>Mi cuenta</h1></div></div>
      @if (auth.usuario(); as u) {
        <div class="card">
          <dl class="dl">
            <dt>Nombre</dt><dd>{{ u.nombres }} {{ u.apellidos }}</dd>
            <dt>Correo</dt><dd>{{ u.email }}</dd>
            <dt>Rol</dt><dd>{{ u.rol }}</dd>
          </dl>
        </div>
      }
      <div class="card" style="margin-top:1rem">
        <h2>Cambiar contraseña</h2>
        <p class="small muted">Mínimo 8 caracteres, con letras y números.</p>
        @if (error()) { <p-message severity="error">{{ error() }}</p-message> }
        <form class="stack" (ngSubmit)="guardar()">
          <div class="field"><label for="a">Contraseña actual</label>
            <p-password inputId="a" name="actual" [ngModel]="actual()" (ngModelChange)="actual.set($event)" [feedback]="false" [toggleMask]="true" /></div>
          <div class="field"><label for="n">Nueva contraseña</label>
            <p-password inputId="n" name="nueva" [ngModel]="nueva()" (ngModelChange)="nueva.set($event)" [toggleMask]="true"
                        promptLabel="Ingrese una contraseña" weakLabel="Débil" mediumLabel="Media" strongLabel="Fuerte" /></div>
          <div class="field"><label for="c">Confirmar nueva contraseña</label>
            <p-password inputId="c" name="confirmar" [ngModel]="confirmar()" (ngModelChange)="confirmar.set($event)" [feedback]="false" [toggleMask]="true" />
            @if (confirmar() && confirmar() !== nueva()) { <small class="err">Las contraseñas no coinciden</small> }</div>
          <div class="row end">
            <p-button type="submit" label="Guardar" icon="pi pi-check" [loading]="guardando()"
                      [disabled]="!actual() || nueva().length < 8 || nueva() !== confirmar()" />
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`.err { color: var(--p-red-500); font-size: .8rem; }`],
})
export class CuentaPage {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(MessageService);
  protected readonly actual = signal('');
  protected readonly nueva = signal('');
  protected readonly confirmar = signal('');
  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected guardar(): void {
    this.guardando.set(true);
    this.error.set(null);
    this.api.cambiarPassword(this.actual(), this.nueva()).subscribe({
      next: () => {
        this.toast.add({ severity: 'success', summary: 'Contraseña actualizada' });
        this.actual.set(''); this.nueva.set(''); this.confirmar.set('');
        this.guardando.set(false);
      },
      error: (e) => { this.error.set(mensajeError(e)); this.guardando.set(false); },
    });
  }
}
