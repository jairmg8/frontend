import { Component } from '@angular/core';

/** Texto de la politica de tratamiento de datos personales (Ley N.° 29733 y su reglamento). */
@Component({
  selector: 'app-politica-datos',
  template: `
    <div class="politica">
      <p class="small muted">Versión v1.0-2026</p>
      <p>En cumplimiento de la <strong>Ley N.° 29733, Ley de Protección de Datos Personales</strong>, y su reglamento
        (D.S. N.° 016-2024-JUS), te informamos cómo tratamos el dato que decides proporcionar en SIMAP.</p>
      <h4>1. Dato que se recopila</h4>
      <p>Únicamente tu número de DNI, de forma <strong>voluntaria</strong>. Puedes enviar tu reporte de forma anónima sin
        entregar ningún dato personal.</p>
      <h4>2. Finalidad</h4>
      <ul>
        <li>Validar internamente la identidad de quien reporta.</li>
        <li>Contactarte, de ser necesario, para ampliar información sobre el reporte.</li>
        <li>Reconocer la participación del personal en la mejora de la seguridad.</li>
      </ul>
      <p>Tu DNI <strong>no</strong> se usará para fines distintos, ni para represalias por el contenido del reporte.</p>
      <h4>3. Seguridad y acceso</h4>
      <p>El DNI se almacena cifrado y solo el Administrador del sistema puede verlo completo. El resto del personal
        únicamente ve si el reporte tiene datos del reportante.</p>
      <h4>4. Conservación</h4>
      <p>Se conserva mientras el reporte esté vigente y hasta un máximo de dos (2) años después de su cierre.</p>
      <h4>5. Tus derechos</h4>
      <p>Puedes ejercer tus derechos de acceso, rectificación, cancelación y oposición (ARCO) comunicándote con el área de
        SSOMA de la empresa, indicando el código de seguimiento de tu reporte.</p>
    </div>
  `,
  styles: [`
    .politica { font-size: .92rem; line-height: 1.55; }
    h4 { margin: 1rem 0 .3rem; font-size: .95rem; }
    ul { margin: 0 0 .75rem; padding-left: 1.2rem; }
  `],
})
export class PoliticaDatos {}
