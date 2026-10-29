import { Component, DestroyRef, inject, input, OnInit, output, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Evidencia } from '../core/models';

/** Carga la evidencia con el token (no se puede usar <img src> directo porque la API esta protegida). */
@Component({
  selector: 'app-evidencia-thumb',
  template: `
    <button type="button" class="thumb thumb-btn" (click)="abrir.emit(url())" [disabled]="!url()"
            [attr.aria-label]="'Ver ' + (evidencia().tipoArchivo === 'VIDEO' ? 'video' : 'foto')">
      @if (error()) {
        <span class="muted small center">No disponible</span>
      } @else if (!url()) {
        <i class="pi pi-spin pi-spinner center"></i>
      } @else if (evidencia().tipoArchivo === 'VIDEO') {
        <video [src]="url()" muted preload="metadata"></video>
        <span class="tag"><i class="pi pi-play"></i> Video</span>
      } @else {
        <img [src]="url()" alt="Evidencia fotográfica" loading="lazy" />
      }
    </button>
  `,
  styles: [`
    .thumb-btn { padding: 0; cursor: zoom-in; width: 100%; }
    .center { position: absolute; inset: 0; margin: auto; display: flex; align-items: center; justify-content: center; }
    .thumb-btn { border: 1px solid var(--app-border); }
  `],
})
export class EvidenciaThumb implements OnInit {
  readonly evidencia = input.required<Evidencia>();
  readonly abrir = output<string | null>();
  protected readonly url = signal<string | null>(null);
  protected readonly error = signal(false);
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.api.archivoEvidencia(this.evidencia().id).subscribe({
      next: (blob) => {
        const u = URL.createObjectURL(blob);
        this.url.set(u);
        this.destroyRef.onDestroy(() => URL.revokeObjectURL(u));
      },
      error: () => this.error.set(true),
    });
  }
}
