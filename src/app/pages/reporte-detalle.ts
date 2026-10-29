import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { Dialog } from 'primeng/dialog';
import { InputNumber } from 'primeng/inputnumber';
import { Message } from 'primeng/message';
import { Select } from 'primeng/select';
import { SelectButton } from 'primeng/selectbutton';
import { Skeleton } from 'primeng/skeleton';
import { Textarea } from 'primeng/textarea';
import { Timeline } from 'primeng/timeline';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { mensajeError } from '../core/errores';
import { etiqueta, EtiquetaPipe } from '../core/etiquetas';
import { Item, ReporteDetalle, Usuario } from '../core/models';
import { agregarArchivos, ArchivoPreview, liberar } from '../shared/archivos';
import { EstadoTag } from '../shared/estado-tag';
import { EvidenciaThumb } from '../shared/evidencia-thumb';

type Modal = 'multa' | 'suspension' | null;

function isoFecha(d: Date | null): string | null {
  if (!d) return null;
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/** Detalle del reporte + gestion SSOMA (RF08-RF11, RF14, RF15) + validacion de DNI (Administrador). */
@Component({
  selector: 'app-reporte-detalle',
  imports: [FormsModule, DatePipe, CurrencyPipe, RouterLink, EtiquetaPipe, EstadoTag, EvidenciaThumb, Button, DatePicker,
    Dialog, InputNumber, Message, Select, SelectButton, Skeleton, Textarea, Timeline],
  template: `
    <div class="container">
      @if (cargando() && !reporte()) {
        <p-skeleton height="2rem" width="40%" class="mb" /><p-skeleton height="16rem" />
      }
      @if (errorCarga()) { <p-message severity="error">{{ errorCarga() }}</p-message> }

      @if (reporte(); as r) {
        <div class="page-head">
          <div>
            <a routerLink="/panel" class="small"><i class="pi pi-arrow-left"></i> Volver al panel</a>
            <h1 class="titulo">{{ r.tipo.nombre | etiqueta }} <span class="mono muted code">{{ r.codigoSeguimiento ?? '#' + r.id }}</span></h1>
            <p class="muted">{{ r.zona.nombre }} · Registrado el {{ r.fechaReporte | date: 'dd/MM/yyyy HH:mm' }}</p>
          </div>
          <app-estado [estado]="r.estado.nombre" />
        </div>

        <div class="layout">
          <!-- ============ Columna principal ============ -->
          <div class="stack">
            <section class="card">
              <h3>Descripción</h3>
              <p class="desc">{{ r.descripcion }}</p>
              <dl class="dl">
                <dt>Zona</dt><dd>{{ r.zona.nombre }}</dd>
                <dt>Equipo / estructura</dt><dd>{{ r.equipo?.nombre ?? '—' }}</dd>
                <dt>Empresa involucrada</dt><dd>{{ r.empresa?.nombre ?? '—' }}</dd>
                <dt>Reportante</dt>
                <dd>@if (r.datosReportante) { <span class="con-dni"><i class="pi pi-id-card"></i> Dejó su DNI</span> }
                    @else { <span class="muted"><i class="pi pi-eye-slash"></i> Anónimo</span> }</dd>
                @if (r.latitud !== null && r.longitud !== null) {
                  <dt>Ubicación GPS</dt>
                  <dd><a [href]="'https://www.openstreetmap.org/?mlat=' + r.latitud + '&mlon=' + r.longitud + '#map=18/' + r.latitud + '/' + r.longitud"
                         target="_blank" rel="noopener noreferrer">{{ r.latitud }}, {{ r.longitud }} <i class="pi pi-external-link small"></i></a></dd>
                }
                @if (r.fechaCierre) { <dt>Fecha de cierre</dt><dd>{{ r.fechaCierre | date: 'dd/MM/yyyy HH:mm' }}</dd> }
              </dl>
            </section>

            <section class="card">
              <div class="card-title"><h3>Evidencias ({{ r.evidencias.length }})</h3></div>
              @if (r.evidencias.length) {
                <div class="gallery lg">
                  @for (e of r.evidencias; track e.id) {
                    <app-evidencia-thumb [evidencia]="e" (abrir)="verEvidencia($event, e.tipoArchivo)" />
                  }
                </div>
              } @else {
                <p class="muted small">El reporte no tiene evidencias adjuntas.</p>
              }

              @if (puedeGestionar() && r.estado.nombre !== 'CERRADO') {
                <div class="add-ev">
                  <span class="small muted">Agregar evidencia (p. ej. de la subsanación):</span>
                  <label class="p-button p-button-sm p-button-outlined sel-btn"><i class="pi pi-paperclip"></i>&nbsp;Seleccionar
                    <input type="file" accept="image/*,video/*" multiple hidden (change)="onArchivos($event)" />
                  </label>
                  @if (nuevos().length) {
                    <span class="small">{{ nuevos().length }} archivo(s)</span>
                    <p-button label="Subir" icon="pi pi-upload" size="small" [loading]="subiendo()" (onClick)="subirEvidencias()" />
                    <p-button label="Cancelar" size="small" [text]="true" severity="secondary" (onClick)="limpiarNuevos()" />
                  }
                </div>
                @for (x of erroresArchivos(); track $index) { <p-message severity="warn" size="small">{{ x }}</p-message> }
              }
            </section>

            <section class="card">
              <h3>Historial y trazabilidad</h3>
              <p-timeline [value]="historial()">
                <ng-template #content let-h>
                  <div class="hist">
                    <div class="row between">
                      <span class="row">
                        @if (h.estadoAnterior) { <app-estado [estado]="h.estadoAnterior" /> <i class="pi pi-arrow-right muted small"></i> }
                        <app-estado [estado]="h.estadoNuevo" />
                      </span>
                      <span class="small muted">{{ h.fechaCambio | date: 'dd/MM/yyyy HH:mm' }}</span>
                    </div>
                    <div class="small"><strong>{{ h.responsable }}</strong></div>
                    @if (h.comentario) { <p class="small">{{ h.comentario }}</p> }
                  </div>
                </ng-template>
              </p-timeline>
            </section>
          </div>

          <!-- ============ Columna lateral ============ -->
          <aside class="stack">
            @if (r.transicionesPermitidas.length) {
              <section class="card">
                <h3>Actualizar estado</h3>
                <form class="stack" (ngSubmit)="cambiarEstado()">
                  <div class="field">
                    <label for="nuevo-estado">Nuevo estado</label>
                    <p-select inputId="nuevo-estado" name="estado" [options]="transiciones()" optionLabel="label" optionValue="value"
                              [ngModel]="idNuevoEstado()" (ngModelChange)="idNuevoEstado.set($event)" placeholder="Selecciona…" appendTo="body" />
                  </div>
                  <div class="field">
                    <label for="comentario">Comentario {{ requiereComentario() ? '*' : '(opcional)' }}</label>
                    <textarea id="comentario" pTextarea name="comentario" [ngModel]="comentario()" (ngModelChange)="comentario.set($event)"
                              maxlength="500" rows="3" [autoResize]="true" [placeholder]="placeholderComentario()"></textarea>
                  </div>
                  <p-button type="submit" label="Guardar cambio" icon="pi pi-check" [fluid]="true" [loading]="guardando()"
                            [disabled]="!idNuevoEstado() || (requiereComentario() && !comentario().trim())" />
                </form>
              </section>
            } @else {
              <section class="card"><p class="small muted sin-margen">Su rol puede consultar este reporte, pero no cambiar su estado.</p></section>
            }

            <!-- Datos del reportante (DNI) -->
            @if (r.datosReportante; as d) {
              <section class="card">
                <div class="card-title">
                  <h3><i class="pi pi-id-card"></i> Datos del reportante</h3>
                  <app-estado [estado]="d.estadoDni" />
                </div>
                <dl class="dl">
                  <dt>DNI</dt>
                  <dd class="mono dni">{{ d.dni }}@if (!d.dniCompleto) {<span class="small muted"> (visible solo para Administrador)</span>}</dd>
                  <dt>Consentimiento</dt>
                  <dd>{{ d.aceptaPolitica ? 'Aceptó la política' : '—' }} {{ d.versionPolitica }}
                    <div class="small muted">{{ d.fechaAceptaPolitica | date: 'dd/MM/yyyy HH:mm' }}</div></dd>
                  @if (d.validadoPor) {
                    <dt>Revisado por</dt><dd>{{ d.validadoPor }}<div class="small muted">{{ d.fechaValidacion | date: 'dd/MM/yyyy HH:mm' }}</div></dd>
                  }
                  @if (d.observacion) { <dt>Observación</dt><dd>{{ d.observacion }}</dd> }
                </dl>
                @if (d.puedeValidar) {
                  <form class="stack validar" (ngSubmit)="validarDni()">
                    <p-selectbutton name="decision" [options]="opcionesDni" optionLabel="label" optionValue="value"
                                    [ngModel]="decisionDni()" (ngModelChange)="decisionDni.set($event)" [fluid]="true" />
                    <textarea pTextarea class="w-full" name="obs" rows="2" [autoResize]="true" maxlength="300" placeholder="Observación (opcional)"
                              [ngModel]="obsDni()" (ngModelChange)="obsDni.set($event)"></textarea>
                    <p-button type="submit" [label]="d.estadoDni === 'PENDIENTE' ? 'Registrar validación' : 'Actualizar validación'"
                              icon="pi pi-shield" [fluid]="true" [outlined]="true" [loading]="guardando()" [disabled]="!decisionDni()" />
                  </form>
                }
              </section>
            }

            @if (auth.tieneRol('SSOMA', 'ADMINISTRADOR', 'GERENCIA')) {
              <section class="card">
                <div class="card-title"><h3>Sanciones</h3></div>
                @if (puedeSancionar()) {
                  <div class="row mb">
                    <p-button label="Multa" icon="pi pi-plus" size="small" [outlined]="true" (onClick)="abrirModal('multa')" />
                    <p-button label="Suspensión" icon="pi pi-plus" size="small" [outlined]="true" severity="danger" (onClick)="abrirModal('suspension')" />
                  </div>
                }
                @for (m of r.multas; track m.id) {
                  <div class="sancion">
                    <div class="row between"><strong>Multa {{ m.monto | currency: 'PEN' : 'S/ ' }}</strong><app-estado [estado]="m.estado" /></div>
                    <div class="small">{{ m.empresa }}</div>
                    <div class="small muted">{{ m.motivo }}</div>
                  </div>
                }
                @for (s of r.suspensiones; track s.id) {
                  <div class="sancion">
                    <div class="row between"><strong>Suspensión</strong><app-estado [estado]="s.activo ? 'EN_PROCESO' : 'CERRADO'" /></div>
                    <div class="small">{{ s.empresa ?? s.usuario }}</div>
                    <div class="small muted">{{ s.motivo }} · {{ s.fechaFin ? 'hasta ' + (s.fechaFin | date: 'dd/MM/yyyy') : 'indefinida' }}</div>
                  </div>
                }
                @if (!r.multas.length && !r.suspensiones.length) { <p class="small muted sin-margen">Sin sanciones registradas.</p> }
              </section>
            }
          </aside>
        </div>
      }
    </div>

    <!-- Multa -->
    <p-dialog header="Registrar multa" [visible]="modal() === 'multa'" (visibleChange)="!$event && modal.set(null)" [modal]="true"
              [draggable]="false" [style]="{ width: 'min(94vw, 520px)' }">
      <form class="stack" (ngSubmit)="guardarMulta()" id="form-multa">
        <div class="field">
          <label for="m-emp">Empresa *</label>
          <p-select inputId="m-emp" name="empresa" [options]="empresas()" optionLabel="nombre" optionValue="id" [filter]="true"
                    [ngModel]="mEmpresa()" (ngModelChange)="mEmpresa.set($event)" placeholder="Selecciona…" appendTo="body" />
        </div>
        <div class="field">
          <label for="m-monto">Monto *</label>
          <p-inputnumber inputId="m-monto" name="monto" mode="currency" currency="PEN" locale="es-PE" [min]="0.01" [max]="99999999"
                         [ngModel]="mMonto()" (ngModelChange)="mMonto.set($event)" />
        </div>
        <div class="field">
          <label for="m-motivo">Motivo *</label>
          <textarea id="m-motivo" pTextarea name="motivo" rows="3" maxlength="300" [ngModel]="mMotivo()" (ngModelChange)="mMotivo.set($event)"></textarea>
        </div>
      </form>
      <ng-template #footer>
        <p-button label="Cancelar" [text]="true" severity="secondary" (onClick)="modal.set(null)" />
        <p-button label="Registrar" icon="pi pi-check" [loading]="guardando()"
                  [disabled]="!mEmpresa() || !mMonto() || !mMotivo().trim()" (onClick)="guardarMulta()" />
      </ng-template>
    </p-dialog>

    <!-- Suspension -->
    <p-dialog header="Suspender acceso" [visible]="modal() === 'suspension'" (visibleChange)="!$event && modal.set(null)" [modal]="true"
              [draggable]="false" [style]="{ width: 'min(94vw, 520px)' }">
      <div class="stack">
        <p-selectbutton [options]="opcionesSujeto" optionLabel="label" optionValue="value" [ngModel]="sSujeto()"
                        (ngModelChange)="sSujeto.set($event)" [allowEmpty]="false" [fluid]="true" />
        @if (sSujeto() === 'EMPRESA') {
          <div class="field">
            <label for="s-emp">Empresa *</label>
            <p-select inputId="s-emp" [options]="empresas()" optionLabel="nombre" optionValue="id" [filter]="true"
                      [ngModel]="sEmpresa()" (ngModelChange)="sEmpresa.set($event)" placeholder="Selecciona…" appendTo="body" />
          </div>
        } @else {
          <div class="field">
            <label for="s-usu">Usuario *</label>
            <p-select inputId="s-usu" [options]="usuarios()" optionLabel="etiqueta" optionValue="id" [filter]="true"
                      [ngModel]="sUsuario()" (ngModelChange)="sUsuario.set($event)" placeholder="Selecciona…" appendTo="body" />
          </div>
        }
        <div class="field">
          <label for="s-fin">Hasta (vacío = indefinida)</label>
          <p-datepicker inputId="s-fin" [ngModel]="sFechaFin()" (ngModelChange)="sFechaFin.set($event)" [minDate]="manana"
                        dateFormat="dd/mm/yy" [showIcon]="true" [showButtonBar]="true" appendTo="body" />
        </div>
        <div class="field">
          <label for="s-motivo">Motivo *</label>
          <textarea id="s-motivo" pTextarea rows="3" maxlength="300" [ngModel]="sMotivo()" (ngModelChange)="sMotivo.set($event)"></textarea>
        </div>
      </div>
      <ng-template #footer>
        <p-button label="Cancelar" [text]="true" severity="secondary" (onClick)="modal.set(null)" />
        <p-button label="Suspender" icon="pi pi-ban" severity="danger" [loading]="guardando()"
                  [disabled]="!sMotivo().trim() || (sSujeto() === 'EMPRESA' ? !sEmpresa() : !sUsuario())" (onClick)="guardarSuspension()" />
      </ng-template>
    </p-dialog>

    <!-- Visor de evidencia -->
    <p-dialog header="Evidencia" [visible]="!!visor()" (visibleChange)="!$event && visor.set(null)" [modal]="true"
              [dismissableMask]="true" [draggable]="false" [style]="{ width: 'min(94vw, 1000px)' }">
      @if (visor(); as v) {
        @if (v.tipo === 'VIDEO') { <video [src]="v.url" controls autoplay playsinline class="visor"></video> }
        @else { <img [src]="v.url" alt="Evidencia" class="visor" /> }
      }
    </p-dialog>
  `,
  styles: [`
    .layout { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 1rem; align-items: start; }
    @media (max-width: 960px) { .layout { grid-template-columns: 1fr; } }
    .titulo { margin-top: .35rem; }
    .code { font-size: .95rem; font-weight: 600; margin-left: .35rem; }
    .desc { white-space: pre-wrap; font-size: 1rem; }
    .con-dni { color: var(--p-primary-color); font-weight: 600; }
    .add-ev { display: flex; align-items: center; gap: .5rem; flex-wrap: wrap; margin-top: 1rem; padding-top: .9rem; border-top: 1px dashed var(--app-border); }
    .sel-btn { cursor: pointer; }
    .hist { padding-bottom: 1rem; }
    .hist p { margin: .2rem 0 0; }
    :host ::ng-deep .p-timeline-event-opposite { display: none; }
    .sancion { padding: .6rem 0; border-top: 1px solid var(--app-border); }
    .dni { font-size: 1.05rem; letter-spacing: .08em; }
    .validar { margin-top: 1rem; padding-top: 1rem; border-top: 1px dashed var(--app-border); }
    .mb { margin-bottom: .75rem; }
    :host ::ng-deep .mb { margin-bottom: .75rem; }
    .sin-margen { margin: 0; }
    .visor { display: block; width: 100%; max-height: 78vh; object-fit: contain; border-radius: 10px; background: #000; }
    h3 .pi { color: var(--p-primary-color); }
  `],
})
export class ReporteDetallePage {
  readonly id = input.required<string>();

  protected readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(MessageService);
  private readonly confirm = inject(ConfirmationService);

  protected readonly reporte = signal<ReporteDetalle | null>(null);
  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly manana = new Date(Date.now() + 86400000);

  protected readonly historial = computed(() => {
    const r = this.reporte();
    if (!r) return [];
    return [
      { id: 0, estadoAnterior: null, estadoNuevo: 'NUEVO', fechaCambio: r.fechaReporte,
        responsable: r.datosReportante ? 'Reportante con DNI' : 'Reportante anónimo', comentario: 'Reporte registrado' },
      ...r.historial,
    ];
  });

  // Cambio de estado
  protected readonly idNuevoEstado = signal<number | null>(null);
  protected readonly comentario = signal('');
  protected readonly transiciones = computed(() =>
    (this.reporte()?.transicionesPermitidas ?? []).map((e) => ({ label: etiqueta(e.nombre), value: e.id })));
  private readonly nombreNuevoEstado = computed(() =>
    this.reporte()?.transicionesPermitidas.find((e) => e.id === this.idNuevoEstado())?.nombre ?? '');
  protected readonly requiereComentario = computed(() => {
    const n = this.nombreNuevoEstado();
    return n === 'SUBSANADO' || n === 'CERRADO' || this.reporte()?.estado.nombre === 'CERRADO';
  });
  protected readonly placeholderComentario = computed(() => {
    switch (this.nombreNuevoEstado()) {
      case 'SUBSANADO': return 'Describe la acción correctiva realizada';
      case 'CERRADO': return 'Conclusión y verificación del cierre';
      default: return 'Observaciones';
    }
  });

  protected readonly puedeGestionar = computed(() => this.auth.tieneRol('SSOMA', 'SUPERVISOR', 'ADMINISTRADOR'));
  protected readonly puedeSancionar = computed(() => this.auth.tieneRol('SSOMA', 'ADMINISTRADOR'));

  // DNI
  protected readonly opcionesDni = [
    { label: 'Validado', value: 'VALIDADO' },
    { label: 'Rechazado', value: 'RECHAZADO' },
  ];
  protected readonly decisionDni = signal<'VALIDADO' | 'RECHAZADO' | null>(null);
  protected readonly obsDni = signal('');

  // Evidencias nuevas
  protected readonly nuevos = signal<ArchivoPreview[]>([]);
  protected readonly erroresArchivos = signal<string[]>([]);
  protected readonly subiendo = signal(false);
  protected readonly visor = signal<{ url: string; tipo: string } | null>(null);

  // Sanciones
  protected readonly opcionesSujeto = [
    { label: 'Empresa', value: 'EMPRESA' },
    { label: 'Persona (usuario)', value: 'USUARIO' },
  ];
  protected readonly modal = signal<Modal>(null);
  protected readonly empresas = signal<Item[]>([]);
  protected readonly usuarios = signal<(Usuario & { etiqueta: string })[]>([]);
  protected readonly mEmpresa = signal<number | null>(null);
  protected readonly mMonto = signal<number | null>(null);
  protected readonly mMotivo = signal('');
  protected readonly sSujeto = signal<'EMPRESA' | 'USUARIO'>('EMPRESA');
  protected readonly sEmpresa = signal<number | null>(null);
  protected readonly sUsuario = signal<number | null>(null);
  protected readonly sFechaFin = signal<Date | null>(null);
  protected readonly sMotivo = signal('');

  constructor() {
    effect(() => this.cargar(Number(this.id())));
  }

  private cargar(id: number): void {
    this.cargando.set(true);
    this.api.reporte(id).subscribe({
      next: (r) => this.aplicar(r),
      error: (e) => { this.errorCarga.set(mensajeError(e, 'No se pudo cargar el reporte')); this.cargando.set(false); },
    });
  }

  private aplicar(r: ReporteDetalle): void {
    this.reporte.set(r);
    this.cargando.set(false);
    this.guardando.set(false);
    this.decisionDni.set(r.datosReportante && r.datosReportante.estadoDni !== 'PENDIENTE' ? r.datosReportante.estadoDni as 'VALIDADO' | 'RECHAZADO' : null);
    this.obsDni.set(r.datosReportante?.observacion ?? '');
  }

  private ok(r: ReporteDetalle, msg: string): void {
    this.aplicar(r);
    this.toast.add({ severity: 'success', summary: msg, life: 3000 });
  }

  private fallo(e: unknown): void {
    this.guardando.set(false);
    this.toast.add({ severity: 'error', summary: 'No se pudo completar', detail: mensajeError(e), life: 6000 });
  }

  protected cambiarEstado(): void {
    const r = this.reporte();
    const idEstado = this.idNuevoEstado();
    if (!r || !idEstado) return;
    const hacer = () => {
      this.guardando.set(true);
      this.api.cambiarEstado(r.id, idEstado, this.comentario().trim()).subscribe({
        next: (nuevo) => { this.idNuevoEstado.set(null); this.comentario.set(''); this.ok(nuevo, 'Estado actualizado'); },
        error: (e) => this.fallo(e),
      });
    };
    if (this.nombreNuevoEstado() === 'CERRADO') {
      this.confirm.confirm({
        header: 'Cerrar reporte', message: '¿Confirmas el cierre del reporte? Quedará registrado en el historial.',
        icon: 'pi pi-lock', acceptLabel: 'Cerrar reporte', rejectLabel: 'Cancelar', accept: hacer,
      });
    } else {
      hacer();
    }
  }

  protected validarDni(): void {
    const r = this.reporte();
    const d = this.decisionDni();
    if (!r || !d) return;
    this.guardando.set(true);
    this.api.validarDni(r.id, d, this.obsDni().trim()).subscribe({
      next: (nuevo) => this.ok(nuevo, d === 'VALIDADO' ? 'DNI validado' : 'DNI marcado como rechazado'),
      error: (e) => this.fallo(e),
    });
  }

  protected verEvidencia(url: string | null, tipo: string): void {
    if (url) this.visor.set({ url, tipo });
  }

  protected async onArchivos(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const r = this.reporte();
    if (!input.files?.length || !r) return;
    const existentes = {
      fotos: r.evidencias.filter((e) => e.tipoArchivo === 'FOTO').length,
      videos: r.evidencias.filter((e) => e.tipoArchivo === 'VIDEO').length,
    };
    const { lista, errores } = await agregarArchivos(this.nuevos(), input.files, existentes);
    this.nuevos.set(lista);
    this.erroresArchivos.set(errores);
    input.value = '';
  }

  protected limpiarNuevos(): void {
    liberar(this.nuevos());
    this.nuevos.set([]);
    this.erroresArchivos.set([]);
  }

  protected subirEvidencias(): void {
    const r = this.reporte();
    if (!r) return;
    this.subiendo.set(true);
    this.api.agregarEvidencias(r.id, this.nuevos().map((a) => a.file)).subscribe({
      next: (nuevo) => { this.limpiarNuevos(); this.subiendo.set(false); this.ok(nuevo, 'Evidencias agregadas'); },
      error: (e) => { this.subiendo.set(false); this.fallo(e); },
    });
  }

  protected abrirModal(m: Modal): void {
    const r = this.reporte();
    if (!this.empresas().length) {
      this.api.catalogos().subscribe({ next: (c) => this.empresas.set(c.empresas) });
    }
    if (m === 'suspension' && !this.usuarios().length) {
      this.api.usuarios().subscribe({
        next: (u) => this.usuarios.set(u.filter((x) => x.activo && x.id !== this.auth.usuario()?.id)
          .map((x) => ({ ...x, etiqueta: `${x.apellidos}, ${x.nombres} (${x.rol})` }))),
      });
    }
    this.mEmpresa.set(r?.empresa?.id ?? null);
    this.sEmpresa.set(r?.empresa?.id ?? null);
    this.mMonto.set(null);
    this.mMotivo.set('');
    this.sMotivo.set('');
    this.sFechaFin.set(null);
    this.sUsuario.set(null);
    this.modal.set(m);
  }

  protected guardarMulta(): void {
    const r = this.reporte();
    if (!r || this.guardando() || !this.mEmpresa() || !this.mMonto() || !this.mMotivo().trim()) return;
    this.guardando.set(true);
    this.api.crearMulta({ idReporte: r.id, idEmpresa: this.mEmpresa()!, monto: Number(this.mMonto()), motivo: this.mMotivo().trim() })
      .subscribe({
        next: () => { this.modal.set(null); this.recargar('Multa registrada'); },
        error: (e) => this.fallo(e),
      });
  }

  protected guardarSuspension(): void {
    const r = this.reporte();
    if (!r || this.guardando()) return;
    this.guardando.set(true);
    const empresa = this.sSujeto() === 'EMPRESA';
    this.api.crearSuspension({
      idReporte: r.id,
      idEmpresa: empresa ? this.sEmpresa() : null,
      idUsuario: empresa ? null : this.sUsuario(),
      motivo: this.sMotivo().trim(),
      fechaFin: isoFecha(this.sFechaFin()),
    }).subscribe({
      next: () => { this.modal.set(null); this.recargar('Suspensión registrada'); },
      error: (e) => this.fallo(e),
    });
  }

  private recargar(msg: string): void {
    const r = this.reporte();
    if (!r) return;
    this.api.reporte(r.id).subscribe({ next: (nuevo) => this.ok(nuevo, msg), error: (e) => this.fallo(e) });
  }
}
