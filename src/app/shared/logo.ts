import { Component, input } from '@angular/core';

@Component({
  selector: 'app-logo',
  template: `
    <span class="logo">
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="currentColor" opacity=".16" />
        <path d="M6 21c3 0 3-2 5-2s2 2 5 2 3-2 5-2 2 2 5 2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
        <path d="M11 16V8h9l-3 3 3 3h-9" fill="currentColor" />
      </svg>
      <span class="txt"><strong>SIMAP</strong>@if (subtitulo()) {<small>{{ subtitulo() }}</small>}</span>
    </span>
  `,
  styles: [`
    .logo { display: inline-flex; align-items: center; gap: .55rem; color: inherit; }
    .txt { display: flex; flex-direction: column; line-height: 1.1; text-align: left; }
    strong { font-size: 1.12rem; letter-spacing: .08em; }
    small { font-size: .68rem; opacity: .75; white-space: nowrap; }
  `],
})
export class Logo {
  readonly subtitulo = input<string>('');
}
