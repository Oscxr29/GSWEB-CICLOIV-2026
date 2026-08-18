import express, { type Request, type Response, type NextFunction } from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app = express();
const PUERTO = 3000;

app.use(express.json());
app.use(helmet());

const limitador = rateLimit({
  windowMs: 60_000,
  max: 10,
  message: { error: "Demasiadas peticiones, intente mas tarde" },
});
app.use(limitador);

app.get("/", (req: Request, res: Response) => {
  res.send("<h1 >Contenedor de libre distribucion activo " + "(Node.js + Express + TypeScript) </h1 >");
});

app.get("/saludo", (req: Request, res: Response) => {
  const nombre = (req.query.nombre as string) ?? "desconocido";
  res.send(`<h1>Hola, ${nombre}!</h1>`);
});

app.post("/saludo", (req: Request, res: Response) => {
  const nombre = req.body.nombre ?? "desconocido";
  res.send(`<h1>Hola, ${nombre}!</h1>`);
});

app.get("/info", (req: Request, res: Response) => {
  res.json({
    fechaServidor: new Date().toISOString(),
    userAgent: req.headers["user-agent"],
  });
});

app.get("/cotizacion", (req: Request, res: Response) => {
  const monto = parseFloat((req.query.monto as string) ?? "0");
  if (isNaN(monto) || monto < 0) {
    res.status(400).json({ error: "monto invalido" });
    return;
  }
  const totalConIva = monto * 1.13;
  res.json({ montoOriginal: monto, iva: monto * 0.13, total: totalConIva });
});

app.get("/factorial", (req: Request, res: Response) => {
  const n = parseInt((req.query.n as string) ?? "-1");
  if (isNaN(n) || n < 0) {
    res.status(400).json({ error: "n invalido" });
    return;
  }
  let resultado = 1;
  for (let i = 2; i <= n; i++) {
    resultado *= i;
  }
  res.json({ n, factorial: resultado });
});

app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Ocurrio un error interno" });
});




app.listen(PUERTO, () => {
  console.log(`Escuchando en http://localhost:${PUERTO}`);
});