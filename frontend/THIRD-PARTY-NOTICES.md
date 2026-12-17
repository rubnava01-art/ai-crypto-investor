# Third-party notices — interfaz

Piezas de interfaz adoptadas el 2026-12-17 tras evaluar repositorios
públicos de GitHub. Ninguna se instaló como dependencia: los
mecanismos se reimplementaron en CSS/SVG propio dentro de este
repositorio. Los avisos se conservan por cortesía y para cumplir
las licencias permisivas de origen.

## Magic UI (MIT)

- Repositorio: https://github.com/magicuidesign/magicui
- Uso aquí: los mecanismos «Shine Border» (degradado radial al
  300 % recortado al borde con máscara exclude) y «Border Beam»
  (degradado cónico girando recortado al anillo del borde),
  reimplementados en CSS puro en `app/globals.css`
  (`.ui-shine-border`, `.ui-border-beam`) sin la dependencia
  Motion del original.
- Licencia: MIT License. Copyright (c) Magic UI.
  Permission is hereby granted, free of charge, to any person
  obtaining a copy of this software and associated documentation
  files (the "Software"), to deal in the Software without
  restriction, including without limitation the rights to use,
  copy, modify, merge, publish, distribute, sublicense, and/or
  sell copies of the Software, and to permit persons to whom the
  Software is furnished to do so, subject to the following
  conditions: The above copyright notice and this permission
  notice shall be included in all copies or substantial portions
  of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT
  WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.

## Lucide (ISC; iconos derivados de Feather: MIT)

- Repositorio: https://github.com/lucide-icons/lucide
- Uso aquí: iconos SVG en línea dibujados en el estilo Lucide
  (24×24, trazo 2, extremos redondos, `currentColor`) en
  `components/StartLanding.tsx`.
- Licencia: ISC License. Copyright (c) Lucide Icons and
  Contributors. Permission to use, copy, modify, and/or
  distribute this software for any purpose with or without fee is
  hereby granted, provided that the above copyright notice and
  this permission notice appear in all copies. THE SOFTWARE IS
  PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
  REGARD TO THIS SOFTWARE. Los iconos derivados del proyecto
  Feather conservan además la licencia MIT de Cole Bemis en el
  archivo LICENSE del repositorio de origen.

## shadcn/ui (MIT) — patrón, sin código copiado

- Repositorio: https://github.com/shadcn-ui/ui
- Uso aquí: el patrón «copiar el componente al repo y ser dueño
  del código» ya era la práctica de la casa (Skeleton, insignias,
  anillo de foco global); este lote no copia código de shadcn/ui,
  solo confirma el patrón. Licencia MIT de origen.
