// /planes: layout passthrough. La metadata vive en page.tsx
// (shareMetadata, servidor); el metadata duplicado que este layout
// traía desde Fase 4 se retiró el 2026-12-17 para que exista una
// sola fuente (título, descripción, canonical y OG/Twitter).
export default function PlanesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
