import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

/**
 * Tema SIMAP sobre Aura: color principal #10304E (azul marino institucional).
 * En modo oscuro se usa un tono mas claro de la misma escala para mantener el contraste.
 */
export const SimapPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#eef3f8',
      100: '#d6e2ee',
      200: '#adc5dc',
      300: '#80a3c5',
      400: '#4f7ba5',
      500: '#10304e',
      600: '#0e2b46',
      700: '#0c253c',
      800: '#0a1f33',
      900: '#081828',
      950: '#05101b',
    },
    colorScheme: {
      light: {
        primary: {
          color: '{primary.500}',
          contrastColor: '#ffffff',
          hoverColor: '{primary.600}',
          activeColor: '{primary.700}',
        },
        highlight: {
          background: '{primary.50}',
          focusBackground: '{primary.100}',
          color: '{primary.700}',
          focusColor: '{primary.800}',
        },
      },
      dark: {
        primary: {
          color: '{primary.300}',
          contrastColor: '{surface.950}',
          hoverColor: '{primary.200}',
          activeColor: '{primary.100}',
        },
        highlight: {
          background: 'color-mix(in srgb, {primary.300}, transparent 84%)',
          focusBackground: 'color-mix(in srgb, {primary.300}, transparent 76%)',
          color: 'rgba(255,255,255,.87)',
          focusColor: 'rgba(255,255,255,.87)',
        },
        surface: {
          0: '#ffffff',
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
          950: '#0a1120',
        },
      },
    },
  },
});
