// servidor-estatico.ts
import * as http from "http";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
const PORT = 3005;
const __filename = fileURLToPath(import.meta.url); // esto es para obtener la ruta del archivo actual en un módulo ES
const __dirname = path.dirname(__filename); // esto es para obtener la ruta del directorio actual en un módulo ES
const servidor = http.createServer((req, res) => {
    const archivo = path.join(__dirname, "..", "public", "saludo.html"); // ruta al archivo saludo.html en la carpeta public
    fs.readFile(archivo, (error, contenido) => {
        if (error) {
            res.writeHead(404, { "Content-Type": "text/plain" });
            res.end("Archivo no encontrado");
            return;
        }
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(contenido);
    }); // esto permite leer el archivo saludo.html y enviarlo como respuesta al cliente
});
servidor.listen(PORT, () => {
    console.log(`Servidor estático escuchando en http://localhost:${PORT}`);
}); // en resumen , este código crea un servidor HTTP que sirve un archivo HTML estático llamado saludo.html desde la carpeta public. Cuando un cliente hace una solicitud al servidor, este lee el archivo y lo envía como respuesta. Si el archivo no se encuentra, devuelve un error 404.
//# sourceMappingURL=servidor-estatico.js.map