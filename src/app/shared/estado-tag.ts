import { Component, computed, input } from '@angular/core';
import { Tag } from 'primeng/tag';
import { etiqueta } from '../core/etiquetas';

type Sev = 'success' | 'secondary' | 'info' | 'warn' | 'danger' | 'contrast' | undefined;

const SEVERIDAD: Record<string, Sev> = {
  NUEVO: 'info',
  EN_REVISION: 'warn',
  EN_PROCESO: undefined, // primario
  SUBSANADO: 'success',
  CERRADO: 'secondary',
  PENDIENTE: 'warn',
  VALIDADO: 'success',
  RECHAZADO: 'danger',
  PAGADA: 'success',
  ANULADA: 'secondary',
  OPERATIVO: 'success',
  EN_MANTENIMIENTO: 'warn',
  FUERA_DE_SERVICIO: 'danger',
};

/** Etiqueta de estado con color + texto (el color nunca va solo). */
@Component({
  selector: 'app-estado',
  imports: [Tag],
  template: `<p-tag [value]="texto()" [severity]="severidad()" [rounded]="true" />`,
})
export class EstadoTag {
  readonly estado = input.required<string>();
  protected readonly texto = computed(() => etiqueta(this.estado()));
  protected readonly severidad = computed(() => SEVERIDAD[this.estado()]);
}
