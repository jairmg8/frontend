import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';

const CLAVE = 'simap_tema';
export const CLASE_OSCURO = 'app-dark';

/** Modo claro / oscuro. Por defecto sigue la preferencia del sistema; la eleccion del usuario se recuerda. */
@Injectable({ providedIn: 'root' })
export class TemaService {
  private readonly doc = inject(DOCUMENT);
  readonly oscuro = signal(false);

  constructor() {
    let guardado: string | null = null;
    try { guardado = localStorage.getItem(CLAVE); } catch { /* sin almacenamiento */ }
    const media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
    this.aplicar(guardado ? guardado === 'oscuro' : !!media?.matches);
    media?.addEventListener?.('change', (e) => {
      let elegido: string | null = null;
      try { elegido = localStorage.getItem(CLAVE); } catch { /* */ }
      if (!elegido) this.aplicar(e.matches);
    });
  }

  alternar(): void {
    const nuevo = !this.oscuro();
    this.aplicar(nuevo);
    try { localStorage.setItem(CLAVE, nuevo ? 'oscuro' : 'claro'); } catch { /* */ }
  }

  private aplicar(oscuro: boolean): void {
    this.oscuro.set(oscuro);
    this.doc.documentElement.classList.toggle(CLASE_OSCURO, oscuro);
    this.doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', oscuro ? '#0a1120' : '#10304E');
  }
}
