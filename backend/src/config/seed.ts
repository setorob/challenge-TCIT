import { db, initDb } from './db.ts';

// `npm run db:seed`: fills an empty posts table with 10 dummy posts (2 pages in the app).
// Does nothing if there are posts already, so running it twice doesn't duplicate them.
const posts: [name: string, description: string][] = [
  ['Bienvenida', 'Primer post de ejemplo para probar la aplicación.'],
  ['Receta de pan', 'Harina, agua, sal y levadura. Hornear 40 minutos a 220 °C.'],
  ['Viaje al sur', 'Notas del recorrido por la Carretera Austral.'],
  ['Lista de compras', 'Leche, huevos, café, palta y tomates.'],
  ['Reunión del lunes', 'Revisar avances del proyecto y definir próximos pasos.'],
  ['Libro recomendado', 'Cien años de soledad, de Gabriel García Márquez.'],
  ['Rutina de ejercicio', 'Trotar 30 minutos y luego estirar 10 minutos.'],
  ['Idea de proyecto', 'Una aplicación para organizar turnos de lectura en grupo.'],
  ['Película del fin de semana', 'Ver algo de ciencia ficción el sábado en la noche.'],
  ['Recordatorio', 'Pagar las cuentas antes del día 10 de cada mes.'],
];

await initDb();
try {
  const { rows } = await db.query<{ count: string }>('SELECT count(*) FROM posts');
  if (rows[0].count !== '0') {
    console.log(`posts already has ${rows[0].count} rows: seed skipped`);
  } else {
    await db.query('INSERT INTO posts (name, description) SELECT * FROM unnest($1::text[], $2::text[])',
      [posts.map((p) => p[0]), posts.map((p) => p[1])]);
    console.log(`seeded ${posts.length} posts`);
  }
} finally {
  await db.end();
}
