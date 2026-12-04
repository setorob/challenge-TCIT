import { initDb } from './config/db.ts';
import { app } from './app.ts';

await initDb();

const port = process.env.PORT || 3001;
app.listen(port, (err) => {
  if (err) throw err; // Express 5 passes listen errors (e.g. EADDRINUSE) here
  console.log(`API on http://localhost:${port}`);
});
