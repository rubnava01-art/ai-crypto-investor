// Chat en vivo (2026-12-24, velocidad): el panel sondea cada ~5 s y
// antes reemplazaba la lista entera en cada respuesta, así que React
// re-renderizaba los mensajes visibles aunque nadie hubiera escrito.
// Comparar la lista nueva con la anterior permite conservar la misma
// referencia (y saltar el re-render) cuando nada cambió; un mensaje
// nuevo, borrado o editado sí produce lista nueva. Solo presentación:
// el sondeo y los datos no cambian.
import type { ChatMessage } from "./api/types";

/** ¿Dos listas de mensajes son idénticas en lo que se muestra? */
export function sameChatMessages(
  prev: ChatMessage[] | null,
  next: ChatMessage[],
): boolean {
  if (prev === null || prev.length !== next.length) return false;
  for (let i = 0; i < next.length; i++) {
    const a = prev[i];
    const b = next[i];
    if (
      a.id !== b.id ||
      a.author_username !== b.author_username ||
      a.author_label !== b.author_label ||
      a.text !== b.text ||
      a.created_at !== b.created_at
    ) {
      return false;
    }
  }
  return true;
}
