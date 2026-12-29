import test from "node:test";
import assert from "node:assert/strict";
import { matchesInicioSearch } from "./inicioSearch";
import type { HomePost } from "./api/types";

const post: HomePost = {
  id: 1, title: "Nueva herramienta", body: "Ya está disponible",
  author_name: "Rubén", author_username: "ruben", comment_count: 2,
  created_at: "2026-12-20T10:00:00Z", updated_at: null,
};
const fmt = (iso: string | null) => (iso ? "20 dic 2026" : "");

test("sigue buscando por título, texto, autor y usuario", () => {
  assert.equal(matchesInicioSearch(post, "herramienta", fmt), true);
  assert.equal(matchesInicioSearch(post, "disponible", fmt), true);
  assert.equal(matchesInicioSearch(post, "rubén", fmt), true);
  assert.equal(matchesInicioSearch(post, "ruben", fmt), true);
});

test("busca por fecha ISO y formateada", () => {
  assert.equal(matchesInicioSearch(post, "2026-12", fmt), true);
  assert.equal(matchesInicioSearch(post, "dic 2026", fmt), true);
  assert.equal(matchesInicioSearch(post, "ene 2027", fmt), false);
});

test("sin búsqueda coincide todo; sin fecha no rompe", () => {
  assert.equal(matchesInicioSearch(post, "", fmt), true);
  assert.equal(matchesInicioSearch({ ...post, created_at: null }, "herramienta", fmt), true);
});
