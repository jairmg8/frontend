import { Component, computed, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { Checkbox } from 'primeng/checkbox';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Select } from 'primeng/select';
import { Skeleton } from 'primeng/skeleton';
import { Textarea } from 'primeng/textarea';
import { MessageService } from 'primeng/api';
import { ApiService } from '../../core/api.service';
import { mensajeError } from '../../core/errores';
import { etiqueta } from '../../core/etiquetas';
import { EquipoPublico, Item, ReporteCreado, ZonaPublica } from '../../core/models';
import { agregarArchivos, ArchivoPreview, esMovil, liberar, LIMITES } from '../../shared/archivos';
import { PoliticaDatos } from './politica-datos';

type Paso = 1 | 2 | 3;

const TIPOS_INFO: Record<string, { icono: string; desc: string }> = {
  MALA_PRACTICA: { icono: 'pi pi-ban', desc: 'Conducta insegura o incumplimiento de normas' },
  INCIDENTE: { icono: 'pi pi-bolt', desc: 'Evento que causó o pudo causar daño' },
  FALLA_EQUIPO: { icono: 'pi pi-wrench', desc: 'Equipo o estructura en mal estado' },
};

/**
 * Registro publico en 3 pantallas (menu progresivo, se puede avanzar o volver a corregir):
 *   1. Evidencia (camara en celular / galeria en escritorio) con miniaturas
 *   2. Que sucedio (tipo, descripcion, equipo, empresa, GPS)
 *   3. Confirmar y enviar (anonimo o dejando DNI con aceptacion de la politica de datos)
 */
@Component({
  selector: 'app-reportar',
  imports: [FormsModule, RouterLink, Button, Checkbox, Dialog, InputText, Message, Select, Skeleton, Textarea, PoliticaDatos],
  templateUrl: './reportar.html',
  styleUrl: './reportar.scss',
})
export class ReportarPage {
  /** Codigo QR de la zona (ruta /r/:codigo) */
  readonly codigo = input.required<string>();

  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(MessageService);

  protected readonly movil = esMovil();
  protected readonly limites = LIMITES;
  protected readonly pasos = [
    { n: 1 as Paso, titulo: 'Evidencia', icono: 'pi pi-camera' },
    { n: 2 as Paso, titulo: '¿Qué sucedió?', icono: 'pi pi-pencil' },
    { n: 3 as Paso, titulo: 'Enviar', icono: 'pi pi-send' },
  ];

  // Carga
  protected readonly zona = signal<ZonaPublica | null>(null);
  protected readonly zonaInvalida = signal(false);
  protected readonly tipos = signal<Item[]>([]);
  protected readonly empresas = signal<Item[]>([]);
  protected readonly equipos = signal<EquipoPublico[]>([]);
  protected readonly errorCarga = signal<string | null>(null);

  // Navegacion
  protected readonly paso = signal<Paso>(1);
  protected readonly maxPaso = signal<Paso>(1);
  protected readonly intentoAvanzar = signal(false);

  // Paso 1
  protected readonly archivos = signal<ArchivoPreview[]>([]);
  protected readonly erroresArchivos = signal<string[]>([]);
  protected readonly procesando = signal(false);
  protected readonly arrastrando = signal(false);
  protected readonly visor = signal<ArchivoPreview | null>(null);
  protected readonly nFotos = computed(() => this.archivos().filter((a) => a.tipo === 'FOTO').length);
  protected readonly nVideos = computed(() => this.archivos().filter((a) => a.tipo === 'VIDEO').length);
  protected readonly lleno = computed(() => this.nFotos() >= LIMITES.maxFotos && this.nVideos() >= LIMITES.maxVideos);

  // Paso 2
  protected readonly idTipo = signal<number | null>(null);
  protected readonly descripcion = signal('');
  protected readonly idEquipo = signal<number | null>(null);
  protected readonly idEmpresa = signal<number | null>(null);
  protected readonly latitud = signal<number | null>(null);
  protected readonly longitud = signal<number | null>(null);
  protected readonly gpsCargando = signal(false);
  protected readonly gpsError = signal<string | null>(null);
  protected readonly paso2Valido = computed(() => this.idTipo() !== null && this.descripcion().trim().length >= 15);
  protected readonly tipoSeleccionado = computed(() => this.tipos().find((t) => t.id === this.idTipo())?.nombre ?? '');

  // Paso 3
  protected readonly dejarDatos = signal(false);
  protected readonly dni = signal('');
  protected readonly acepta = signal(false);
  protected readonly verPolitica = signal(false);
  protected readonly website = signal('');
  protected readonly dniValido = computed(() => /^\d{8}$/.test(this.dni()));
  protected readonly paso3Valido = computed(() => !this.dejarDatos() || (this.dniValido() && this.acepta()));

  // Envio
  protected readonly enviando = signal(false);
  protected readonly errorEnvio = signal<string | null>(null);
  protected readonly creado = signal<ReporteCreado | null>(null);
  private inicio = Date.now();

  constructor() {
    inject(DestroyRef).onDestroy(() => liberar(this.archivos()));
    effect(() => this.cargar(this.codigo()));
  }

  /* ------------------------------ Carga ------------------------------ */

  private cargar(codigo: string): void {
    this.zona.set(null);
    this.zonaInvalida.set(false);
    this.api.zonaPorQr(codigo).subscribe({
      next: (z) => {
        this.zona.set(z);
        this.api.equiposDeZona(z.id).subscribe({ next: (e) => this.equipos.set(e) });
      },
      error: () => this.zonaInvalida.set(true),
    });
    if (!this.tipos().length) {
      this.api.catalogos().subscribe({
        next: (c) => { this.tipos.set(c.tipos); this.empresas.set(c.empresas); },
        error: (e) => this.errorCarga.set(mensajeError(e)),
      });
    }
  }

  protected etiqueta = etiqueta;
  protected infoTipo(nombre: string) {
    return TIPOS_INFO[nombre] ?? { icono: 'pi pi-flag', desc: '' };
  }

  /* ---------------------------- Navegacion ---------------------------- */

  protected irA(p: Paso): void {
    if (p > this.maxPaso()) return;
    this.paso.set(p);
    this.intentoAvanzar.set(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected siguiente(): void {
    const actual = this.paso();
    if (actual === 2 && !this.paso2Valido()) {
      this.intentoAvanzar.set(true);
      return;
    }
    const nuevo = Math.min(3, actual + 1) as Paso;
    if (nuevo > this.maxPaso()) this.maxPaso.set(nuevo);
    this.irA(nuevo);
  }

  protected atras(): void {
    if (this.paso() > 1) this.irA((this.paso() - 1) as Paso);
  }

  /* ------------------------ Paso 1: evidencias ------------------------ */

  protected async onArchivos(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    if (input.files?.length) await this.procesar(input.files);
    input.value = '';
  }

  protected onDragOver(ev: DragEvent): void {
    ev.preventDefault();
    this.arrastrando.set(true);
  }

  protected async onDrop(ev: DragEvent): Promise<void> {
    ev.preventDefault();
    this.arrastrando.set(false);
    if (ev.dataTransfer?.files?.length) await this.procesar(ev.dataTransfer.files);
  }

  private async procesar(files: FileList): Promise<void> {
    this.procesando.set(true);
    const { lista, errores } = await agregarArchivos(this.archivos(), files);
    this.archivos.set(lista);
    this.erroresArchivos.set(errores);
    this.procesando.set(false);
  }

  protected quitar(i: number, ev?: Event): void {
    ev?.stopPropagation();
    const lista = [...this.archivos()];
    const [q] = lista.splice(i, 1);
    if (q) URL.revokeObjectURL(q.url);
    this.archivos.set(lista);
    this.erroresArchivos.set([]);
  }

  /* ---------------------- Paso 2: que sucedio ---------------------- */

  protected obtenerGps(): void {
    if (!('geolocation' in navigator)) { this.gpsError.set('Tu navegador no permite obtener la ubicación.'); return; }
    this.gpsCargando.set(true);
    this.gpsError.set(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.latitud.set(Number(pos.coords.latitude.toFixed(6)));
        this.longitud.set(Number(pos.coords.longitude.toFixed(6)));
        this.gpsCargando.set(false);
      },
      () => {
        this.gpsError.set('No se pudo obtener la ubicación (requiere permiso y conexión segura HTTPS).');
        this.gpsCargando.set(false);
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }

  protected quitarGps(): void {
    this.latitud.set(null);
    this.longitud.set(null);
  }

  /* ------------------------ Paso 3: envio ------------------------ */

  protected soloDigitos(valor: string): void {
    this.dni.set((valor ?? '').replace(/\D/g, '').slice(0, 8));
  }

  protected elegirAnonimo(): void {
    this.dejarDatos.set(false);
    this.dni.set('');
    this.acepta.set(false);
  }

  protected aceptarPolitica(): void {
    this.acepta.set(true);
    this.verPolitica.set(false);
  }

  protected enviar(): void {
    if (!this.paso2Valido()) { this.irA(2); this.intentoAvanzar.set(true); return; }
    if (!this.paso3Valido() || this.enviando()) { this.intentoAvanzar.set(true); return; }
    const z = this.zona();
    if (!z) return;
    this.enviando.set(true);
    this.errorEnvio.set(null);
    this.api.crearReporte({
      idTipoReporte: this.idTipo(),
      idZona: z.id,
      idEquipo: this.idEquipo(),
      idEmpresaInvolucrada: this.idEmpresa(),
      descripcion: this.descripcion().trim(),
      latitud: this.latitud(),
      longitud: this.longitud(),
      dni: this.dejarDatos() ? this.dni() : null,
      aceptaPolitica: this.dejarDatos() && this.acepta(),
      tiempoLlenadoMs: Date.now() - this.inicio,
      website: this.website(),
    }, this.archivos().map((a) => a.file)).subscribe({
      next: (r) => {
        this.creado.set(r);
        this.enviando.set(false);
        window.scrollTo({ top: 0 });
      },
      error: (e) => {
        this.errorEnvio.set(mensajeError(e, 'No se pudo registrar el reporte'));
        this.enviando.set(false);
      },
    });
  }

  protected copiar(codigo: string): void {
    navigator.clipboard?.writeText(codigo)
      .then(() => this.toast.add({ severity: 'success', summary: 'Código copiado', life: 2000 }))
      .catch(() => undefined);
  }

  protected nuevo(): void {
    liberar(this.archivos());
    this.archivos.set([]);
    this.erroresArchivos.set([]);
    this.idTipo.set(null);
    this.descripcion.set('');
    this.idEquipo.set(null);
    this.idEmpresa.set(null);
    this.quitarGps();
    this.elegirAnonimo();
    this.creado.set(null);
    this.errorEnvio.set(null);
    this.maxPaso.set(1);
    this.paso.set(1);
    this.inicio = Date.now();
  }

  protected cambiarZona(): void {
    this.router.navigate(['/']);
  }
}
