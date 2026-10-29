import { CurrencyPipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { Message } from 'primeng/message';
import { SelectButton } from 'primeng/selectbutton';
import { Skeleton } from 'primeng/skeleton';
import { ApiService } from '../core/api.service';
import { mensajeError } from '../core/errores';
import { etiqueta } from '../core/etiquetas';
import { Conteo, Dashboard } from '../core/models';

interface Barra { etiqueta: string; total: number; pct: number; }

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function iso(d: Date | null): string | undefined {
  if (!d) return undefined;
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function hace(dias: number): Date {
  return new Date(Date.now() - dias * 86400000);
}

/** RF12: indicadores y estadisticas. RF13: reincidencia de empresas. */
@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, DecimalPipe, CurrencyPipe, NgTemplateOutlet, Button, DatePicker, Message, SelectButton, Skeleton],
  template: `
    <div class="container">
      <div class="page-head">
        <div>
          <h1>Dashboard</h1>
          <p class="muted">Indicadores de reportes, atención y sanciones.</p>
        </div>
      </div>

      <!-- Filtros en una fila sobre los graficos -->
      <form class="card filter-row" (ngSubmit)="cargar()">
        <div class="presets">
          <span class="label">Rango</span>
          <p-selectbutton name="preset" [options]="presets" optionLabel="texto" optionValue="dias" [ngModel]="preset()"
                          (ngModelChange)="aplicarPreset($event)" [allowEmpty]="false" size="small" />
        </div>
        <div class="field"><label for="d">Desde</label>
          <p-datepicker inputId="d" name="desde" [ngModel]="desde()" (ngModelChange)="desde.set($event)" dateFormat="dd/mm/yy" [showIcon]="true" appendTo="body" /></div>
        <div class="field"><label for="h">Hasta</label>
          <p-datepicker inputId="h" name="hasta" [ngModel]="hasta()" (ngModelChange)="hasta.set($event)" dateFormat="dd/mm/yy" [showIcon]="true" appendTo="body" /></div>
        <p-button type="submit" label="Aplicar" icon="pi pi-filter" (onClick)="preset.set(null)" />
      </form>

      @if (error()) { <p-message severity="error" class="mt">{{ error() }}</p-message> }
      @if (cargando() && !datos()) {
        <div class="grid grid-4 mt">@for (i of [1, 2, 3, 4]; track i) { <p-skeleton height="110px" borderRadius="14px" /> }</div>
      }

      @if (datos(); as d) {
        <div class="grid grid-4" style="margin-top:1rem">
          <div class="card kpi"><span class="kpi-label">Reportes</span><span class="kpi-value">{{ d.totalReportes }}</span>
            <span class="kpi-sub">en el periodo</span></div>
          <div class="card kpi"><span class="kpi-label">Abiertos</span><span class="kpi-value">{{ d.abiertos }}</span>
            <span class="kpi-sub">{{ d.cerrados }} cerrados · {{ tasaCierre() | number: '1.0-0' }}% de cierre</span></div>
          <div class="card kpi"><span class="kpi-label">Tiempo medio de cierre</span>
            <span class="kpi-value">{{ d.tiempoPromedioCierreHoras === null ? '—' : tiempoCierre() }}</span>
            <span class="kpi-sub">desde el reporte hasta el cierre</span></div>
          <div class="card kpi"><span class="kpi-label">Multas pendientes</span><span class="kpi-value">{{ d.multasPendientes }}</span>
            <span class="kpi-sub">{{ d.montoMultasPendiente | currency: 'PEN' : 'S/ ' }} · {{ d.suspensionesActivas }} suspensiones activas</span></div>
        </div>

        <!-- Tendencia mensual (columnas, una sola serie) -->
        <section class="card" style="margin-top:1rem">
          <div class="card-title">
            <h3>Reportes por mes</h3>
            <p-button [label]="verTabla() ? 'Ver gráfico' : 'Ver tabla'" [icon]="verTabla() ? 'pi pi-chart-bar' : 'pi pi-table'" size="small" [text]="true" (onClick)="verTabla.set(!verTabla())" />
          </div>
          @if (verTabla()) {
            <div><table class="table">
              <thead><tr><th>Mes</th><th class="right">Reportes</th></tr></thead>
              <tbody>@for (m of d.tendenciaMensual; track m.etiqueta) { <tr><td>{{ mesLargo(m.etiqueta) }}</td><td class="right num">{{ m.total }}</td></tr> }</tbody>
            </table></div>
          } @else {
            <div class="colchart" role="img" [attr.aria-label]="'Reportes por mes, máximo ' + maxMes()">
              <div class="axis">
                @for (t of ticks(); track t) { <span [style.bottom.%]="(t / maxMes()) * 100">{{ t }}</span> }
              </div>
              <div class="plot"><div class="area">
                @for (t of ticks(); track t) { <div class="gridline" [style.bottom.%]="(t / maxMes()) * 100"></div> }
                <div class="cols">
                  @for (m of d.tendenciaMensual; track m.etiqueta) {
                    <div class="col" (mouseenter)="hover.set(m)" (mouseleave)="hover.set(null)" (focus)="hover.set(m)" (blur)="hover.set(null)" tabindex="0">
                      @if (hover() === m) { <div class="tip"><strong>{{ m.total }}</strong> reportes<br /><span>{{ mesLargo(m.etiqueta) }}</span></div> }
                      <div class="bar" [class.dim]="hover() && hover() !== m" [style.height.%]="(m.total / maxMes()) * 100"></div>
                      <span class="xlbl">{{ mesCorto(m.etiqueta) }}</span>
                    </div>
                  }
                </div>
              </div></div>
            </div>
          }
        </section>

        <div class="grid grid-2" style="margin-top:1rem">
          <section class="card">
            <h3>Por estado</h3>
            <ng-container *ngTemplateOutlet="barras; context: { $implicit: porEstado() }" />
          </section>
          <section class="card">
            <h3>Por tipo de reporte</h3>
            <ng-container *ngTemplateOutlet="barras; context: { $implicit: porTipo() }" />
          </section>
          <section class="card">
            <h3>Por zona</h3>
            <ng-container *ngTemplateOutlet="barras; context: { $implicit: porZona() }" />
          </section>
          <section class="card">
            <h3>Empresas con más reportes (reincidencia)</h3>
            <ng-container *ngTemplateOutlet="barras; context: { $implicit: porEmpresa() }" />
          </section>
        </div>
      }
    </div>

    <ng-template #barras let-items>
      @if (items.length === 0) {
        <p class="muted small">Sin datos en el periodo.</p>
      } @else {
        <ul class="hbars">
          @for (b of items; track b.etiqueta) {
            <li [title]="b.etiqueta + ': ' + b.total">
              <span class="hb-lbl">{{ b.etiqueta }}</span>
              <span class="hb-track"><span class="hb-bar" [style.width.%]="b.pct"></span></span>
              <span class="hb-val num">{{ b.total }}</span>
            </li>
          }
        </ul>
      }
    </ng-template>
  `,
  styles: [`
    .filter-row { display: flex; flex-wrap: wrap; align-items: flex-end; gap: .75rem; }
    .filter-row .field { width: 180px; }
    .presets { display: flex; flex-direction: column; gap: .35rem; margin-right: auto; }
    .mt { display: block; margin-top: 1rem; }
    .table { width: 100%; border-collapse: collapse; font-size: .9rem; }
    .table th, .table td { padding: .5rem .75rem; border-bottom: 1px solid var(--app-border); text-align: left; }
    .table .right { text-align: right; }

    .colchart { display: grid; grid-template-columns: 32px 1fr; height: 240px; padding-top: 24px; }
    .axis { position: relative; height: calc(100% - 22px); }
    .axis span { position: absolute; right: 6px; transform: translateY(50%); font-size: .72rem; color: var(--muted); }
    .plot { position: relative; height: 100%; }
    .area { position: absolute; left: 0; right: 0; top: 0; bottom: 22px; }
    .gridline { position: absolute; left: 0; right: 0; height: 1px; background: var(--grid); }
    .cols { position: absolute; inset: 0; display: flex; gap: 2px; }
    .col { position: relative; flex: 1; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; outline: none; min-width: 0; }
    .col:focus-visible { background: var(--primary-soft); }
    .bar { width: min(70%, 36px); background: var(--bar); border-radius: 4px 4px 0 0; transition: opacity .15s; }
    .bar.dim { opacity: .45; }
    .xlbl { position: absolute; bottom: -20px; font-size: .72rem; color: var(--muted); white-space: nowrap; }
    .tip { position: absolute; top: -24px; z-index: 2; background: var(--surface); border: 1px solid var(--border);
      box-shadow: var(--shadow); border-radius: 8px; padding: .35rem .6rem; font-size: .78rem; white-space: nowrap; pointer-events: none; }
    .tip span { color: var(--muted); }

    .hbars { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: .55rem; }
    .hbars li { display: grid; grid-template-columns: minmax(90px, 38%) 1fr 36px; align-items: center; gap: .6rem; }
    .hb-lbl { font-size: .85rem; color: var(--text-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .hb-track { height: 14px; background: var(--surface-2); border-radius: 4px; overflow: hidden; }
    .hb-bar { display: block; height: 100%; background: var(--bar); border-radius: 0 4px 4px 0; }
    .hb-val { font-weight: 700; font-size: .85rem; text-align: right; }
  `],
})
export class DashboardPage implements OnInit {
  private readonly api = inject(ApiService);
  protected readonly presets = [
    { dias: 30, texto: '30 días' },
    { dias: 90, texto: '90 días' },
    { dias: 365, texto: '12 meses' },
  ];
  protected readonly preset = signal<number | null>(365);
  protected readonly desde = signal<Date | null>(hace(365));
  protected readonly hasta = signal<Date | null>(new Date());
  protected readonly datos = signal<Dashboard | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly hover = signal<Conteo | null>(null);
  protected readonly verTabla = signal(false);

  protected readonly tasaCierre = computed(() => {
    const d = this.datos();
    return d && d.totalReportes ? (d.cerrados / d.totalReportes) * 100 : 0;
  });
  protected readonly tiempoCierre = computed(() => {
    const h = this.datos()?.tiempoPromedioCierreHoras ?? 0;
    return h >= 48 ? `${(h / 24).toFixed(1)} d` : `${h.toFixed(1)} h`;
  });
  protected readonly maxMes = computed(() => {
    const max = Math.max(1, ...(this.datos()?.tendenciaMensual.map((m) => m.total) ?? [1]));
    const paso = this.paso(max);
    return Math.ceil(max / paso) * paso;
  });
  protected readonly ticks = computed(() => {
    const max = this.maxMes();
    const paso = this.paso(max);
    const t: number[] = [];
    for (let v = 0; v <= max; v += paso) t.push(v);
    return t;
  });

  protected readonly porEstado = computed(() => this.barras(this.datos()?.porEstado ?? [], true));
  protected readonly porTipo = computed(() => this.barras(this.datos()?.porTipo ?? [], true));
  protected readonly porZona = computed(() => this.barras(this.datos()?.porZona ?? []));
  protected readonly porEmpresa = computed(() =>
    this.barras((this.datos()?.empresasReincidentes ?? []).map((e) => ({ etiqueta: e.empresa, total: e.reportes }))));

  ngOnInit(): void { this.cargar(); }

  protected aplicarPreset(dias: number): void {
    this.preset.set(dias);
    this.desde.set(hace(dias));
    this.hasta.set(new Date());
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.api.dashboard(iso(this.desde()), iso(this.hasta())).subscribe({
      next: (d) => { this.datos.set(d); this.cargando.set(false); },
      error: (e) => { this.error.set(mensajeError(e)); this.cargando.set(false); },
    });
  }

  protected mesCorto(ym: string): string {
    const [y, m] = ym.split('-').map(Number);
    return `${MESES[(m ?? 1) - 1]} ${String(y).slice(2)}`;
  }

  protected mesLargo(ym: string): string {
    const [y, m] = ym.split('-').map(Number);
    return new Date(y ?? 2000, (m ?? 1) - 1, 1).toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });
  }

  private paso(max: number): number {
    if (max <= 5) return 1;
    if (max <= 10) return 2;
    if (max <= 25) return 5;
    const pot = Math.pow(10, Math.floor(Math.log10(max)));
    return max / pot <= 2 ? pot / 2 : pot;
  }

  private barras(items: Conteo[], traducir = false): Barra[] {
    const max = Math.max(1, ...items.map((i) => i.total));
    return items.map((i) => ({
      etiqueta: traducir ? etiqueta(i.etiqueta) : i.etiqueta,
      total: i.total,
      pct: (i.total / max) * 100,
    }));
  }
}
