import express, { type Request, type Response, type NextFunction } from "express"; // Importa el módulo express y los tipos Request, Response y NextFunction desde el paquete "express" para manejar solicitudes HTTP y respuestas en la aplicación.
import helmet from "helmet"; // Importa el módulo helmet desde el paquete "helmet" para mejorar la seguridad de la aplicación Express mediante la configuración de encabezados HTTP.
import rateLimit from "express-rate-limit";
import path from "node:path"; // importa el módulo path de Node.js para trabajar con rutas de archivos
import { fileURLToPath } from "node:url"; // Importa la función fileURLToPath desde el módulo "url" de Node.js para convertir una URL de archivo en una ruta de archivo del sistema operativo.
import fs from "node:fs/promises"; // Importa el módulo fs/promises de Node.js para operaciones asincrónicas con archivos.

const ___filename = fileURLToPath(import.meta.url); // Convierte la URL del módulo actual (import.meta.url) en una ruta de archivo del sistema operativo y la asigna a la constante ___filename. Esto es útil para obtener la ruta del archivo actual en un entorno de módulos ES.
const ___dirname = path.dirname(___filename); // Obtiene el directorio que contiene el archivo actual (___filename) utilizando la función dirname del módulo path y lo asigna a la constante ___dirname. Esto es útil para construir rutas relativas a partir del directorio actual.


const app= express();
const PUERTO= 4000;
const DB_PATH = path.join(___dirname, "./../db/db.json"); // Construye la ruta completa al archivo "db.json" ubicado en el directorio "db" que está un nivel por encima del directorio actual (___dirname). La función path.join se utiliza para crear una ruta compatible con el sistema operativo.
const limiter = rateLimit({
    windowMs: 60_000,
    max: 20,
    message: { error: "Demasiadas peticiones por ahora, intente por favor mas tarde" },
}); // Crea un limitador de velocidad utilizando el middleware express-rate-limit. Este limitador restringe el número de solicitudes que un cliente puede hacer en un período de tiempo determinado (windowMs) y devuelve un mensaje de error si se excede el límite (max). En este caso, se permite un máximo de 20 solicitudes por minuto (60,000 ms).

// Middlewares y seguridad 

app.use(limiter); // Aplica el limitador de velocidad (limiter) como middleware global en la aplicación Express. Esto significa que todas las rutas y solicitudes estarán sujetas a las restricciones definidas por el limitador, ayudando a prevenir abusos y ataques de denegación de servicio (DoS).
app.use(express.json()); // para leer los json en los metdoos post 
app.use(helmet()); // funciona


// Funciones para manejar la db 

async function leerDB(): Promise<any> {
    try {
        await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
        const contenido = await fs.readFile(DB_PATH, "utf-8");

        if (!contenido.trim()) {
            const inicial = { productos: [] };
            await fs.writeFile(DB_PATH, JSON.stringify(inicial, null, 2), "utf-8");
            return inicial;
        }

        return JSON.parse(contenido);
    } catch (error) {
        console.error("Error al leer la base de datos:", error);
        const inicial = { productos: [] };
        await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
        await fs.writeFile(DB_PATH, JSON.stringify(inicial, null, 2), "utf-8");
        return inicial;
    }
}

async function escribirDB(data: any): Promise<void> {
    try {
        await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
        await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
    } catch (error) {
        console.error("Error al escribir en la base de datos:", error);
    }
}

// GET productos
app.get("/productos", async (_req: Request, res: Response) => {
    try {
        const db = await leerDB();
        res.json(db.productos);
    } catch (error) {
        console.error("Error al obtener los productos:", error);
        res.status(500).json({ error: "Error al obtener los productos" });
    }
});

// GET producto por id
app.get("/productos/:id", async (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const db = await leerDB();
        const producto = db.productos.find((p: any) => p.id === id);

        if (!producto) {
            res.status(404).json({ error: "Producto no encontrado" });
            return;
        }

        res.json(producto);
    } catch (error) {
        console.error("Error al obtener el producto:", error);
        res.status(500).json({ error: "Error al obtener el producto" });
    }
});


//POST /productos => crear un nuevo producto
app.post("/productos", async (req: Request, res: Response) => {
    const { nombre, precio, stock } = req.body;

    if (!nombre || typeof nombre !== "string" || nombre.trim().length < 2) {
        return res.status(400).json({ error: "El nombre no venir vacio y debe tener mas de 2 caracteres" });
    }

    if (!precio || typeof precio !== "number" || precio <= 0) {
        return res.status(400).json({ error: "El precio no puede ser negativo" });
    }

    if (!stock || typeof stock !== "number" || stock < 0) {
        return res.status(400).json({ error: "El stock no puede ser negativo" });
    }

    try {
        const db = await leerDB();
        const nuevoId = db.productos.length > 0 ? Math.max(...db.productos.map((p: any) => p.id)) + 1 : 1;

        const nuevoProducto = {
            id: nuevoId,
            nombre: nombre.trim(),
            precio,
            stock,
        };

        db.productos.push(nuevoProducto);
        await escribirDB(db);
        return res.status(201).json({
            message: "Producto agregado exitosamente",
            producto: nuevoProducto,
        });
    } catch (error) {
        console.error("Error al agregar el producto:", error);
        return res.status(500).json({ error: "Error al agregar el producto" });
    }
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error("Error en la aplicación:", err);
    res.status(500).json({ error: "Error interno del servidor" });
});

app.listen(PUERTO, () => {
    console.log(`Servidor escuchando en http://localhost:${PUERTO}`);
});
