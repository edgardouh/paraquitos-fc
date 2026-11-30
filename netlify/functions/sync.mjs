import { tryServerRefresh } from "../lib/refresh.mjs";

// Corre solo cada 10 minutos aunque nadie tenga el sitio abierto.
export default async () => {
  const r = await tryServerRefresh({ force: true });
  console.log("sync", JSON.stringify(r));
};
export const config = { schedule: "*/10 * * * *" };
