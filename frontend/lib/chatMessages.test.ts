import test from "node:test";
import assert from "node:assert/strict";
import { sameChatMessages } from "./chatMessages";
import type { ChatMessage } from "./api/types";

const base: ChatMessage[] = [
  { id: 1, author_username: "ruben", author_label: "Rubén", text: "Hola", created_at: "2026-12-24T10:00:00Z" },
  { id: 2, author_username: "ana", author_label: "Ana", text: "Buenas", created_at: "2026-12-24T10:01:00Z" },
];
const copia = () => base.map((m) => ({ ...m }));

test("chatMessages: una copia idéntica se reconoce como sin cambios", () => {
  assert.ok(sameChatMessages(base, copia()));
  assert.ok(sameChatMessages([], []));
});

test("chatMessages: sin lista anterior nunca es 'sin cambios'", () => {
  assert.ok(!sameChatMessages(null, copia()));
});

test("chatMessages: un mensaje nuevo o borrado sí es cambio", () => {
  assert.ok(!sameChatMessages(base, [...copia(), { id: 3, author_username: "ana", author_label: "Ana", text: "Otro", created_at: null }]));
  assert.ok(!sameChatMessages(base, copia().slice(0, 1)));
});

test("chatMessages: texto o autor editados sí son cambio", () => {
  const editado = copia();
  editado[0].text = "Hola a todos";
  assert.ok(!sameChatMessages(base, editado));
  const renombrado = copia();
  renombrado[1].author_label = "Ana María";
  assert.ok(!sameChatMessages(base, renombrado));
});

test("chatMessages: otro id en la misma posición sí es cambio", () => {
  const cambiado = copia();
  cambiado[1].id = 9;
  assert.ok(!sameChatMessages(base, cambiado));
});
