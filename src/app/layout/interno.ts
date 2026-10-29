import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { Avatar } from 'primeng/avatar';
import { Button } from 'primeng/button';
import { Drawer } from 'primeng/drawer';
import { Menu } from 'primeng/menu';
import { filter } from 'rxjs';
import { AuthService, RolSimap } from '../core/auth.service';
import { Logo } from '../shared/logo';
import { TemaToggle } from '../shared/tema-toggle';

interface Enlace { ruta: string; texto: string; icono: string; roles: RolSimap[]; admin?: boolean; }

const ENLACES: Enlace[] = [
  { ruta: '/panel', texto: 'Panel SSOMA', icono: 'pi pi-inbox', roles: ['SSOMA', 'SUPERVISOR', 'GERENCIA', 'ADMINISTRADOR'] },
  { ruta: '/dashboard', texto: 'Dashboard', icono: 'pi pi-chart-bar', roles: ['SSOMA', 'SUPERVISOR', 'GERENCIA', 'ADMINISTRADOR'] },
  { ruta: '/sanciones', texto: 'Sanciones', icono: 'pi pi-exclamation-triangle', roles: ['SSOMA', 'GERENCIA', 'ADMINISTRADOR'] },
  { ruta: '/admin/dni', texto: 'Validación de DNI', icono: 'pi pi-id-card', roles: ['ADMINISTRADOR'], admin: true },
  { ruta: '/admin/zonas', texto: 'Zonas y QR', icono: 'pi pi-qrcode', roles: ['SSOMA', 'ADMINISTRADOR'], admin: true },
  { ruta: '/admin/equipos', texto: 'Equipos', icono: 'pi pi-cog', roles: ['SSOMA', 'ADMINISTRADOR', 'SUPERVISOR'], admin: true },
  { ruta: '/admin/empresas', texto: 'Empresas', icono: 'pi pi-building', roles: ['SSOMA', 'ADMINISTRADOR'], admin: true },
  { ruta: '/admin/usuarios', texto: 'Usuarios', icono: 'pi pi-users', roles: ['ADMINISTRADOR'], admin: true },
  { ruta: '/admin/auditoria', texto: 'Auditoría', icono: 'pi pi-history', roles: ['ADMINISTRADOR', 'SSOMA'], admin: true },
];

@Component({
  selector: 'app-layout-interno',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Button, Menu, Drawer, Avatar, Logo, TemaToggle],
  template: `
    <header class="topbar">
      <div class="inner">
        <span class="solo-movil"><p-button icon="pi pi-bars" [text]="true" [rounded]="true" styleClass="hdr-btn" ariaLabel="Menú" (onClick)="drawer.set(true)" /></span>
        <a [routerLink]="auth.inicio()" class="brand"><app-logo subtitulo="Gestión SSOMA" /></a>

        <nav class="nav solo-escritorio">
          @for (e of principales(); track e.ruta) {
            <a [routerLink]="e.ruta" routerLinkActive="active"><i [class]="e.icono"></i>{{ e.texto }}</a>
          }
          @if (administracion().length) {
            <button type="button" class="nav-btn" (click)="menuAdmin.toggle($event)">
              <i class="pi pi-sliders-h"></i>Administración <i class="pi pi-angle-down small-i"></i>
            </button>
            <p-menu #menuAdmin [model]="itemsAdmin()" [popup]="true" appendTo="body" />
          }
        </nav>

        <div class="right">
          <a class="btn-reportar solo-escritorio" routerLink="/" target="_blank" rel="noopener"><i class="pi pi-external-link"></i> Formulario público</a>
          <app-tema-toggle />
          @if (auth.usuario(); as u) {
            <button type="button" class="user" (click)="menuUsuario.toggle($event)" aria-label="Menú de usuario">
              <p-avatar [label]="iniciales()" shape="circle" styleClass="avatar" />
              <span class="user-txt solo-escritorio"><span>{{ u.nombres }}</span><small>{{ u.rol }}</small></span>
            </button>
            <p-menu #menuUsuario [model]="itemsUsuario" [popup]="true" appendTo="body" />
          }
        </div>
      </div>
    </header>

    <p-drawer [visible]="drawer()" (visibleChange)="drawer.set($event)" header="SIMAP" position="left" styleClass="drawer-nav">
      <nav class="drawer-links">
        @for (e of todos(); track e.ruta) {
          <a [routerLink]="e.ruta" routerLinkActive="active"><i [class]="e.icono"></i>{{ e.texto }}</a>
        }
        <a routerLink="/cuenta" routerLinkActive="active"><i class="pi pi-user"></i>Mi cuenta</a>
        <a routerLink="/" target="_blank" rel="noopener"><i class="pi pi-external-link"></i>Formulario público</a>
        <button type="button" (click)="auth.logout()"><i class="pi pi-sign-out"></i>Cerrar sesión</button>
      </nav>
    </p-drawer>

    <main><router-outlet /></main>
  `,
  styles: [`
    .topbar { position: sticky; top: 0; z-index: 40; background: var(--brand); color: #fff; box-shadow: 0 2px 12px rgba(0,0,0,.15); }
    :host-context(.app-dark) .topbar { background: #0d2238; }
    .inner { max-width: 1240px; margin: 0 auto; padding: 0 12px; min-height: 62px; display: flex; align-items: center; gap: .75rem; }
    .brand { color: #fff; text-decoration: none !important; }
    .nav { display: flex; align-items: center; gap: .15rem; margin-left: 1rem; }
    .nav a, .nav-btn {
      display: inline-flex; align-items: center; gap: .45rem; color: rgba(255,255,255,.82); padding: .5rem .75rem;
      border-radius: 9px; font-weight: 600; font-size: .9rem; background: none; border: 0; cursor: pointer; font-family: inherit;
      text-decoration: none !important; white-space: nowrap;
    }
    .nav a:hover, .nav-btn:hover { background: rgba(255,255,255,.1); color: #fff; }
    .nav a.active { background: rgba(255,255,255,.16); color: #fff; }
    .small-i { font-size: .75rem; }
    .right { margin-left: auto; display: flex; align-items: center; gap: .35rem; }
    .btn-reportar { color: #fff; font-size: .82rem; font-weight: 600; padding: .4rem .7rem; border: 1px solid rgba(255,255,255,.3); border-radius: 9px; text-decoration: none !important; white-space: nowrap; }
    .btn-reportar:hover { background: rgba(255,255,255,.1); }
    .user { display: flex; align-items: center; gap: .5rem; background: none; border: 0; color: #fff; cursor: pointer; padding: .25rem; border-radius: 10px; font-family: inherit; }
    .user:hover { background: rgba(255,255,255,.1); }
    :host ::ng-deep .avatar { background: #cfe0f1; color: var(--brand); font-weight: 800; }
    .user-txt { display: flex; flex-direction: column; line-height: 1.1; text-align: left; }
    .user-txt small { font-size: .68rem; opacity: .75; }
    :host ::ng-deep .hdr-btn { color: #fff !important; }
    .drawer-links { display: flex; flex-direction: column; gap: .15rem; }
    .drawer-links a, .drawer-links button {
      display: flex; align-items: center; gap: .7rem; padding: .75rem .8rem; border-radius: 10px; color: var(--app-text);
      font-weight: 600; text-decoration: none !important; background: none; border: 0; font: inherit; cursor: pointer; text-align: left;
    }
    .drawer-links a:hover, .drawer-links button:hover { background: var(--app-soft); }
    .drawer-links a.active { background: var(--p-highlight-background); color: var(--p-primary-color); }
    .solo-movil { display: none; }
    @media (max-width: 1100px) {
      .solo-escritorio { display: none !important; }
      .solo-movil { display: inline-flex; }
    }
  `],
})
export class LayoutInterno {
  protected readonly auth = inject(AuthService);
  protected readonly drawer = signal(false);

  protected readonly todos = computed(() => ENLACES.filter((e) => this.auth.tieneRol(...e.roles)));
  protected readonly principales = computed(() => this.todos().filter((e) => !e.admin));
  protected readonly administracion = computed(() => this.todos().filter((e) => e.admin));
  protected readonly itemsAdmin = computed<MenuItem[]>(() =>
    this.administracion().map((e) => ({ label: e.texto, icon: e.icono, routerLink: e.ruta })));
  protected readonly itemsUsuario: MenuItem[] = [
    { label: 'Mi cuenta', icon: 'pi pi-user', routerLink: '/cuenta' },
    { separator: true },
    { label: 'Cerrar sesión', icon: 'pi pi-sign-out', command: () => this.auth.logout() },
  ];

  constructor() {
    inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.drawer.set(false));
  }

  protected iniciales(): string {
    const u = this.auth.usuario();
    return u ? ((u.nombres[0] ?? '') + (u.apellidos[0] ?? '')).toUpperCase() : '';
  }
}
