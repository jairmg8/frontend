import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { LoginResponse, UsuarioSesion } from './models';

const KEY_TOKEN = 'simap_token';
const KEY_USER = 'simap_usuario';
const KEY_EXP = 'simap_expira';

export type RolSimap = 'SSOMA' | 'SUPERVISOR' | 'OPERATIVO' | 'GERENCIA' | 'ADMINISTRADOR';

/** Roles que gestionan reportes (ven el panel). */
export const ROLES_GESTION: RolSimap[] = ['SSOMA', 'SUPERVISOR', 'GERENCIA', 'ADMINISTRADOR'];

function leer(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function escribir(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch { /* almacenamiento no disponible */ }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _usuario = signal<UsuarioSesion | null>(this.cargarUsuario());
  readonly usuario = this._usuario.asReadonly();
  readonly autenticado = computed(() => this._usuario() !== null);
  readonly rol = computed(() => (this._usuario()?.rol ?? '').toUpperCase() as RolSimap | '');

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/login', { email, password }).pipe(
      tap((r) => {
        escribir(KEY_TOKEN, r.token);
        escribir(KEY_EXP, r.expiraEn);
        escribir(KEY_USER, JSON.stringify(r.usuario));
        this._usuario.set(r.usuario);
      }),
    );
  }

  logout(redirigir = true): void {
    escribir(KEY_TOKEN, null);
    escribir(KEY_EXP, null);
    escribir(KEY_USER, null);
    this._usuario.set(null);
    if (redirigir) this.router.navigate(['/login']);
  }

  /** Token vigente o null (si expiro se cierra la sesion local). */
  token(): string | null {
    const t = leer(KEY_TOKEN);
    const exp = leer(KEY_EXP);
    if (!t || !exp) return null;
    if (new Date(exp).getTime() <= Date.now()) {
      this.logout(false);
      return null;
    }
    return t;
  }

  tieneRol(...roles: RolSimap[]): boolean {
    const r = this.rol();
    return r !== '' && roles.includes(r);
  }

  esGestor(): boolean {
    return this.tieneRol(...ROLES_GESTION);
  }

  /** Ruta de inicio segun el rol. */
  inicio(): string {
    if (!this.autenticado()) return '/';
    if (this.tieneRol('GERENCIA')) return '/dashboard';
    if (this.esGestor()) return '/panel';
    return '/cuenta';
  }

  private cargarUsuario(): UsuarioSesion | null {
    const raw = leer(KEY_USER);
    const exp = leer(KEY_EXP);
    if (!raw || !exp || new Date(exp).getTime() <= Date.now()) return null;
    try { return JSON.parse(raw) as UsuarioSesion; } catch { return null; }
  }
}
