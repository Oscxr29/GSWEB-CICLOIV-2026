// contenedor dinamico
import * as http from "http";
const PORT = 3006;
const servidor = http.createServer((req, res) => {
    const host = req.headers.host ?? `localhost:${PORT}`;
    const url = new URL(req.url ?? "/", `http://${host}`);
    if (url.pathname === "/hora-saludo") {
        const nombre = url.searchParams.get("nombre") || "visitante";
        const hora = new Date().getHours();
        const saludo = hora < 12 ? "Buenos días" : hora < 18 ? "Buenas tardes" : "Buenas noches";
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(`<h1>${saludo}, ${nombre}!</h1>`);
        return;
    }
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Ruta no encontrada");
});
servidor.listen(PORT, () => {
    console.log(`Servidor dinámico escuchando en http://localhost:${PORT}`);
});
//# sourceMappingURL=contenedor-web.js.map