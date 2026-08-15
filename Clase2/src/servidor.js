import http, { IncomingMessage, ServerResponse } from "http";
function manejarMensaje(nombre) {
    return `<h1>Hola ${nombre} desde el servidor</h1>
<p>Bienvenidos a tu primer contenedor</p>`;
}
const servidor = http.createServer((req, res) => {
    const host = req.headers.host ?? "localhost:3000";
    const url = new URL(req.url ?? "/", `http://${host}`);
    if (url.pathname === "/") {
        res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Servidor funcionando. Usa /saludar?nombre=Oscar o /suma?a=2&b=3");
        return;
    }
    if (url.pathname === "/saludo" || url.pathname === "/saludar") {
        const nombre = url.searchParams.get("nombre") ?? "desconocido";
        res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(`Hola, ${nombre}!`);
        return;
    }
    if (url.pathname === "/suma") {
        const a = Number(url.searchParams.get("a") ?? 0);
        const b = Number(url.searchParams.get("b") ?? 0);
        res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(`El resultado de ${a} + ${b} es ${a + b}`);
        return;
    }
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Ruta no encontrada");
});
const puerto = Number(process.env.PORT ?? 3000);
servidor.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
        console.error(`El puerto ${puerto} ya está en uso. Cierra el proceso que lo usa o cambia PORT.`);
        return;
    }
    throw error;
});
servidor.listen(puerto, () => {
    console.log(`Servidor en http://localhost:${puerto}`);
});
//# sourceMappingURL=servidor.js.map