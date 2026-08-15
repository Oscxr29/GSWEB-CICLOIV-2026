import express, {} from "express";
const app = express();
const PUERTO = 3000;
app.use(express.json());
app.get("/", (req, res) => {
    res.send("<h1 >Contenedor de libre distribucion activo " + "(Node.js + Express + TypeScript) </h1 >");
});
app.get("/saludo", (req, res) => {
    const nombre = req.query.nombre ?? "desconocido";
    res.send(`<h1>Hola, ${nombre}!</h1>`);
});
app.post("/saludo", (req, res) => {
    const nombre = req.body.nombre ?? "desconocido";
    res.send(`<h1>Hola, ${nombre}!</h1>`);
});
app.get("/info", (req, res) => {
    res.json({
        fechaServidor: new Date().toISOString(),
        userAgent: req.headers["user-agent"],
    });
});
app.get("/cotizacion", (req, res) => {
    const monto = parseFloat(req.query.monto ?? "0");
    if (isNaN(monto) || monto < 0) {
        res.status(400).json({ error: "monto invalido" });
        return;
    }
    const totalConIva = monto * 1.13;
    res.json({ montoOriginal: monto, iva: monto * 0.13, total: totalConIva });
});
app.get("/factorial", (req, res) => {
    const n = parseInt(req.query.n ?? "-1");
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
app.listen(PUERTO, () => {
    console.log(`Escuchando en http://localhost:${PUERTO}`);
});
//# sourceMappingURL=servidor.js.map