import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import QRCode from 'qrcode';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { MessageService } from 'primeng/api';
import { ApiService } from '../../core/api.service';
import { mensajeError } from '../../core/errores';
import { Zona } from '../../core/models';

interface FormZona { id: number | null; nombre: string; descripcion: string; codigoQR: string; activo: boolean; }
interface QrZona { zona: Zona; url: string; dataUrl: string; }

/** Zonas operativas y sus codigos QR (RF06/RF17). */
@Component({
  selector: 'app-zonas',
  imports: [FormsModule, Button, Dialog, InputText, Message, TableModule, Tag, ToggleSwitch],
  template: `
    <div class="container">
      <div class="page-head">
        <div><h1>Zonas y códigos QR</h1><p class="muted">Imprime el QR de cada zona y colócalo en campo: abre directamente la pantalla de evidencia.</p></div>
        <p-button label="Nueva zona" icon="pi pi-plus" (onClick)="nuevo()" />
      </div>
      <div class="card tabla-card">
        <p-table [value]="zonas()" [rowHover]="true" styleClass="tabla-movil" size="small" dataKey="id" [loading]="cargando()">
          <ng-template #header><tr><th>Zona</th><th>Descripción</th><th>Código QR</th><th>Estado</th><th></th></tr></ng-template>
          <ng-template #body let-z>
            <tr>
              <td data-label="Zona"><strong>{{ z.nombre }}</strong></td>
              <td data-label="Descripción">{{ z.descripcion ?? '—' }}</td>
              <td data-label="Código" class="mono">{{ z.codigoQR }}</td>
              <td data-label="Estado"><p-tag [value]="z.activo ? 'Activa' : 'Inactiva'" [severity]="z.activo ? 'success' : 'secondary'" [rounded]="true" /></td>
              <td class="nowrap">
                <p-button icon="pi pi-qrcode" label="QR" size="small" [outlined]="true" [disabled]="!z.activo" (onClick)="verQr(z)" />
                <p-button icon="pi pi-pencil" size="small" [text]="true" ariaLabel="Editar" (onClick)="editar(z)" />
              </td>
            </tr>
          </ng-template>
          <ng-template #emptymessage><tr><td colspan="5" class="empty">No hay zonas registradas.</td></tr></ng-template>
        </p-table>
      </div>
    </div>

    <p-dialog [header]="form()?.id ? 'Editar zona' : 'Nueva zona'" [visible]="!!form()" (visibleChange)="!$event && form.set(null)"
              [modal]="true" [draggable]="false" [style]="{ width: 'min(94vw, 520px)' }">
      @if (form(); as f) {
        <form class="stack" id="form-zona" (ngSubmit)="guardar(f)">
          @if (errorForm()) { <p-message severity="error">{{ errorForm() }}</p-message> }
          <div class="field"><label for="z-n">Nombre *</label><input id="z-n" pInputText name="nombre" [(ngModel)]="f.nombre" maxlength="100" /></div>
          <div class="field"><label for="z-d">Descripción</label><input id="z-d" pInputText name="descripcion" [(ngModel)]="f.descripcion" maxlength="300" /></div>
          <div class="field"><label for="z-q">Código QR</label>
            <input id="z-q" pInputText class="mono" name="codigoQR" [(ngModel)]="f.codigoQR" maxlength="100" placeholder="Se genera automáticamente" />
            <span class="hint">Letras, números, guion o guion bajo. Si lo cambias, deberás reimprimir el QR.</span></div>
          <label class="row"><p-toggleswitch name="activo" [(ngModel)]="f.activo" /> Zona activa</label>
        </form>
      }
      <ng-template #footer>
        <p-button label="Cancelar" [text]="true" severity="secondary" (onClick)="form.set(null)" />
        <p-button label="Guardar" icon="pi pi-check" [loading]="guardando()" [disabled]="!form()?.nombre?.trim()" (onClick)="guardar(form()!)" />
      </ng-template>
    </p-dialog>

    <p-dialog [header]="'QR · ' + (qr()?.zona?.nombre ?? '')" [visible]="!!qr()" (visibleChange)="!$event && qr.set(null)"
              [modal]="true" [draggable]="false" [dismissableMask]="true" [style]="{ width: 'min(94vw, 460px)' }">
      @if (qr(); as q) {
        <div class="qr">
          <p class="muted small">Escanea para reportar en esta zona</p>
          <img [src]="q.dataUrl" alt="Código QR de la zona" width="280" height="280" />
          <div class="mono small">{{ q.zona.codigoQR }}</div>
          <div class="small muted url">{{ q.url }}</div>
          <p-message severity="info" size="small" class="aviso">El QR apunta a la dirección desde la que abriste SIMAP. Para celulares,
            abre SIMAP con la IP o dominio del servidor (no localhost).</p-message>
        </div>
      }
      <ng-template #footer>
        <a class="p-button p-button-outlined dl" [href]="qr()?.dataUrl" [attr.download]="'QR-' + qr()?.zona?.codigoQR + '.png'"><i class="pi pi-download"></i>&nbsp;PNG</a>
        <p-button label="Imprimir" icon="pi pi-print" (onClick)="imprimir(qr()!)" />
      </ng-template>
    </p-dialog>
  `,
  styles: [`
    .tabla-card { padding: .5rem; }
    .qr { text-align: center; }
    .qr img { display: block; margin: .5rem auto; background: #fff; padding: 8px; border-radius: 8px; max-width: 100%; height: auto; }
    .url { overflow-wrap: anywhere; }
    .aviso { display: block; margin-top: .75rem; text-align: left; }
    .dl { text-decoration: none !important; }
  `],
})
export class ZonasPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly toast = inject(MessageService);
  protected readonly zonas = signal<Zona[]>([]);
  protected readonly cargando = signal(true);
  protected readonly form = signal<FormZona | null>(null);
  protected readonly qr = signal<QrZona | null>(null);
  protected readonly guardando = signal(false);
  protected readonly errorForm = signal<string | null>(null);

  ngOnInit(): void { this.cargar(); }

  private cargar(): void {
    this.api.zonas().subscribe({
      next: (z) => { this.zonas.set(z); this.cargando.set(false); },
      error: (e) => { this.cargando.set(false); this.toast.add({ severity: 'error', summary: 'Error', detail: mensajeError(e) }); },
    });
  }

  protected nuevo(): void {
    this.errorForm.set(null);
    this.form.set({ id: null, nombre: '', descripcion: '', codigoQR: '', activo: true });
  }

  protected editar(z: Zona): void {
    this.errorForm.set(null);
    this.form.set({ id: z.id, nombre: z.nombre, descripcion: z.descripcion ?? '', codigoQR: z.codigoQR, activo: z.activo });
  }

  protected guardar(f: FormZona): void {
    if (!f.nombre.trim() || this.guardando()) return;
    this.guardando.set(true);
    this.api.guardarZona(f.id, { nombre: f.nombre, descripcion: f.descripcion, codigoQR: f.codigoQR, activo: f.activo }).subscribe({
      next: () => { this.guardando.set(false); this.form.set(null); this.toast.add({ severity: 'success', summary: 'Zona guardada' }); this.cargar(); },
      error: (e) => { this.errorForm.set(mensajeError(e)); this.guardando.set(false); },
    });
  }

  protected async verQr(z: Zona): Promise<void> {
    const url = `${window.location.origin}/r/${encodeURIComponent(z.codigoQR)}`;
    const dataUrl = await QRCode.toDataURL(url, { width: 560, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#10304E', light: '#FFFFFF' } });
    this.qr.set({ zona: z, url, dataUrl });
  }

  protected imprimir(q: QrZona): void {
    const w = window.open('', '_blank', 'width=600,height=700');
    if (!w) return;
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] ?? c));
    w.document.write(`<!doctype html><html><head><title>QR ${esc(q.zona.nombre)}</title>
      <style>body{font-family:system-ui,Arial;text-align:center;padding:40px;color:#10304E}h1{margin:0 0 4px}p{color:#555}
      img{width:340px;height:340px}.c{font-family:monospace;font-size:18px}</style></head><body>
      <h1>SIMAP · ${esc(q.zona.nombre)}</h1><p>Escanea para reportar malas prácticas, incidentes o fallas</p>
      <img src="${q.dataUrl}" alt="QR" /><div class="c">${esc(q.zona.codigoQR)}</div>
      <script>window.onload=function(){window.print()}<\/script></body></html>`);
    w.document.close();
  }
}
