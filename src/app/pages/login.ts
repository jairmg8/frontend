import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Password } from 'primeng/password';
import { AuthService } from '../core/auth.service';
import { mensajeError } from '../core/errores';
import { Logo } from '../shared/logo';
import { TemaToggle } from '../shared/tema-toggle';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink, Button, InputText, Message, Password, Logo, TemaToggle],
  template: `
    <div class="wrap">
      <div class="tema"><app-tema-toggle /></div>
      <div class="card login">
        <div class="brand"><app-logo subtitulo="Sistema Integral de Mejoras y Acciones Portuarias" /></div>
        <h1>Acceso personal</h1>
        <p class="muted small">SSOMA, supervisores, gerencia y administradores.</p>
        @if (error()) { <p-message severity="error" class="mb">{{ error() }}</p-message> }
        <form class="stack" (ngSubmit)="ingresar()">
          <div class="field">
            <label for="email">Correo</label>
            <input id="email" pInputText type="email" name="email" [ngModel]="email()" (ngModelChange)="email.set($event)"
                   autocomplete="username" required maxlength="150" />
          </div>
          <div class="field">
            <label for="password">Contraseña</label>
            <p-password inputId="password" name="password" [ngModel]="password()" (ngModelChange)="password.set($event)"
                        [feedback]="false" [toggleMask]="true" autocomplete="current-password" />
          </div>
          <p-button type="submit" label="Ingresar" icon="pi pi-sign-in" [loading]="cargando()" [fluid]="true"
                    [disabled]="!email() || !password()" />
        </form>
        <p class="small muted pie">¿Quieres reportar algo? <a routerLink="/">Hazlo sin cuenta</a></p>
      </div>
    </div>
  `,
  styles: [`
    .wrap { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 16px;
      background: radial-gradient(circle at 20% 10%, #1b4b73 0, transparent 45%), linear-gradient(160deg, #10304e 0%, #0a1f33 100%); }
    .tema { position: fixed; top: 10px; right: 10px; color: #fff; }
    .login { width: 100%; max-width: 420px; padding: 2rem 1.75rem; }
    .brand { color: var(--p-primary-color); margin-bottom: 1.25rem; }
    .mb { display: block; margin-bottom: 1rem; }
    .pie { margin: 1.25rem 0 0; text-align: center; }
  `],
})
export class LoginPage {
  readonly volver = input<string>();
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected ingresar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.auth.login(this.email().trim(), this.password()).subscribe({
      next: () => {
        const destino = this.volver();
        // Solo rutas internas relativas (evita redirecciones abiertas)
        const seguro = destino && /^\/(?!\/)[\w\-/?=&.%]*$/.test(destino);
        this.router.navigateByUrl(seguro ? destino! : this.auth.inicio());
      },
      error: (e) => { this.error.set(mensajeError(e, 'No se pudo iniciar sesión')); this.cargando.set(false); },
    });
  }
}
