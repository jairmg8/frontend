import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Logo } from '../shared/logo';
import { TemaToggle } from '../shared/tema-toggle';

/** Layout del registro publico: minimo, pensado para celular. El logo lleva al menu de zonas. */
@Component({
  selector: 'app-layout-publico',
  imports: [RouterOutlet, RouterLink, Logo, TemaToggle],
  template: `
    <header class="pub-header">
      <div class="pub-inner">
        <a routerLink="/" class="brand" aria-label="Ir al menú de zonas"><app-logo subtitulo="Reporta y mejora" /></a>
        <app-tema-toggle />
      </div>
    </header>
    <main><router-outlet /></main>
    <footer class="pub-footer">
      <a routerLink="/seguimiento">Consultar un reporte</a>
      <span aria-hidden="true">·</span>
      <a routerLink="/login">Acceso personal</a>
    </footer>
  `,
  styles: [`
    .pub-header { position: sticky; top: 0; z-index: 30; background: var(--brand); color: #fff; box-shadow: 0 2px 10px rgba(0,0,0,.12); }
    :host-context(.app-dark) .pub-header { background: #0d2238; }
    .pub-inner { max-width: 760px; margin: 0 auto; padding: 0 12px 0 16px; min-height: 58px; display: flex; align-items: center; justify-content: space-between; }
    .brand { color: #fff; text-decoration: none !important; }
    main { min-height: calc(100vh - 58px - 56px); }
    .pub-footer { display: flex; gap: .6rem; justify-content: center; padding: 1.1rem; font-size: .85rem; color: var(--app-muted); }
    .pub-footer a { color: var(--app-muted); }
  `],
})
export class LayoutPublico {}
