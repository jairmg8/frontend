import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Auditoria, Catalogos, DniReporte, Dashboard, Empresa, Equipo, EquipoPublico, Multa, NuevoReporte, Pagina, ReporteCreado,
  ReporteDetalle, ReporteResumen, Rol, Seguimiento, Suspension, Usuario, Zona, ZonaPublica,
} from './models';

function params(obj: Record<string, unknown>): HttpParams {
  let p = new HttpParams();
  for (const [k, v] of Object.entries(obj)) {
    if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
  }
  return p;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  /* ---------- Publico ---------- */
  catalogos(): Observable<Catalogos> {
    return this.http.get<Catalogos>('/api/public/catalogos');
  }
  zonaPorQr(codigo: string): Observable<ZonaPublica> {
    return this.http.get<ZonaPublica>(`/api/public/zonas/qr/${encodeURIComponent(codigo)}`);
  }
  equiposDeZona(idZona: number): Observable<EquipoPublico[]> {
    return this.http.get<EquipoPublico[]>(`/api/public/zonas/${idZona}/equipos`);
  }
  crearReporte(datos: NuevoReporte, archivos: File[]): Observable<ReporteCreado> {
    const fd = new FormData();
    fd.append('datos', new Blob([JSON.stringify(datos)], { type: 'application/json' }));
    archivos.forEach((a) => fd.append('archivos', a, a.name));
    return this.http.post<ReporteCreado>('/api/public/reportes', fd);
  }
  seguimiento(codigo: string): Observable<Seguimiento> {
    return this.http.get<Seguimiento>(`/api/public/seguimiento/${encodeURIComponent(codigo)}`);
  }

  /* ---------- Reportes ---------- */
  reportes(filtros: Record<string, unknown>): Observable<Pagina<ReporteResumen>> {
    return this.http.get<Pagina<ReporteResumen>>('/api/reportes', { params: params(filtros) });
  }
  validarDni(id: number, estado: 'VALIDADO' | 'RECHAZADO', observacion: string): Observable<ReporteDetalle> {
    return this.http.put<ReporteDetalle>(`/api/reportes/${id}/dni`, { estado, observacion });
  }
  bandejaDni(estado: string, pagina: number, tamanio = 20): Observable<Pagina<DniReporte>> {
    return this.http.get<Pagina<DniReporte>>('/api/reportes/dni', { params: params({ estado, pagina, tamanio }) });
  }
  reporte(id: number): Observable<ReporteDetalle> {
    return this.http.get<ReporteDetalle>(`/api/reportes/${id}`);
  }
  cambiarEstado(id: number, idEstadoNuevo: number, comentario: string): Observable<ReporteDetalle> {
    return this.http.put<ReporteDetalle>(`/api/reportes/${id}/estado`, { idEstadoNuevo, comentario });
  }
  agregarEvidencias(id: number, archivos: File[]): Observable<ReporteDetalle> {
    const fd = new FormData();
    archivos.forEach((a) => fd.append('archivos', a, a.name));
    return this.http.post<ReporteDetalle>(`/api/reportes/${id}/evidencias`, fd);
  }
  archivoEvidencia(idEvidencia: number): Observable<Blob> {
    return this.http.get(`/api/reportes/evidencias/${idEvidencia}/archivo`, { responseType: 'blob' });
  }

  /* ---------- Dashboard ---------- */
  dashboard(desde?: string, hasta?: string): Observable<Dashboard> {
    return this.http.get<Dashboard>('/api/dashboard', { params: params({ desde, hasta }) });
  }

  /* ---------- Sanciones ---------- */
  multas(estado?: string, idEmpresa?: number | null): Observable<Multa[]> {
    return this.http.get<Multa[]>('/api/sanciones/multas', { params: params({ estado, idEmpresa }) });
  }
  crearMulta(body: { idReporte: number; idEmpresa: number; monto: number; motivo: string }): Observable<Multa> {
    return this.http.post<Multa>('/api/sanciones/multas', body);
  }
  cambiarEstadoMulta(id: number, estado: string): Observable<Multa> {
    return this.http.put<Multa>(`/api/sanciones/multas/${id}/estado`, { estado });
  }
  suspensiones(soloActivas = false): Observable<Suspension[]> {
    return this.http.get<Suspension[]>('/api/sanciones/suspensiones', { params: params({ soloActivas }) });
  }
  crearSuspension(body: { idReporte: number; idEmpresa: number | null; idUsuario: number | null; motivo: string; fechaFin: string | null }): Observable<Suspension> {
    return this.http.post<Suspension>('/api/sanciones/suspensiones', body);
  }
  finalizarSuspension(id: number): Observable<Suspension> {
    return this.http.put<Suspension>(`/api/sanciones/suspensiones/${id}/finalizar`, {});
  }

  /* ---------- Administracion ---------- */
  zonas(): Observable<Zona[]> { return this.http.get<Zona[]>('/api/admin/zonas'); }
  guardarZona(id: number | null, body: Partial<Zona>): Observable<Zona> {
    return id ? this.http.put<Zona>(`/api/admin/zonas/${id}`, body) : this.http.post<Zona>('/api/admin/zonas', body);
  }
  equipos(idZona?: number | null): Observable<Equipo[]> {
    return this.http.get<Equipo[]>('/api/admin/equipos', { params: params({ idZona }) });
  }
  guardarEquipo(id: number | null, body: Partial<Equipo>): Observable<Equipo> {
    return id ? this.http.put<Equipo>(`/api/admin/equipos/${id}`, body) : this.http.post<Equipo>('/api/admin/equipos', body);
  }
  empresas(): Observable<Empresa[]> { return this.http.get<Empresa[]>('/api/admin/empresas'); }
  guardarEmpresa(id: number | null, body: Partial<Empresa>): Observable<Empresa> {
    return id ? this.http.put<Empresa>(`/api/admin/empresas/${id}`, body) : this.http.post<Empresa>('/api/admin/empresas', body);
  }
  roles(): Observable<Rol[]> { return this.http.get<Rol[]>('/api/admin/roles'); }
  usuarios(): Observable<Usuario[]> { return this.http.get<Usuario[]>('/api/admin/usuarios'); }
  guardarUsuario(id: number | null, body: Record<string, unknown>): Observable<Usuario> {
    return id ? this.http.put<Usuario>(`/api/admin/usuarios/${id}`, body) : this.http.post<Usuario>('/api/admin/usuarios', body);
  }
  auditoria(tabla: string, pagina: number): Observable<Pagina<Auditoria>> {
    return this.http.get<Pagina<Auditoria>>('/api/admin/auditoria', { params: params({ tabla, pagina }) });
  }
  cambiarPassword(actual: string, nueva: string): Observable<void> {
    return this.http.put<void>('/api/auth/password', { actual, nueva });
  }
}
