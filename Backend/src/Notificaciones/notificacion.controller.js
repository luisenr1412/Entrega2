const NotificacionModel = require('./notificacion.model');
const fs = require('fs');
const path = require('path');
const dbPath = path.join(__dirname, '../../database.json');

// 1. GET - Obtener todas las notificaciones
exports.getNotificaciones = (req, res) => {
    try {
        const notificaciones = NotificacionModel.obtenerTodas();
        res.status(200).json(notificaciones);
    } catch (error) {
        res.status(500).json({ error: "Error al leer las notificaciones" });
    }
};

// 2. POST - Crear notificación
exports.crearNotificacion = (req, res) => {
    try {
        const { titulo, mensaje, empresaId } = req.body;
        if (!titulo || !mensaje) {
            return res.status(400).json({ error: "El título y el mensaje son obligatorios" });
        }

        // Buscar el nombre real de la empresa
        let empresaNombre = 'Empresa Aliada';
        try {
            const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
            const empresa = db.empresas?.find(e => e.id === empresaId);
            if (empresa) empresaNombre = empresa.nombre;
        } catch (e) { /* fallback */ }

        const nuevaNotificacion = {
            id: Date.now().toString(),
            titulo,
            mensaje,
            fecha: new Date().toISOString(),
            empresaId: empresaId || 'desconocida',
            empresaNombre
        };

        NotificacionModel.guardar(nuevaNotificacion);
        res.status(201).json({ mensaje: "Notificación publicada con éxito", notificacion: nuevaNotificacion });
    } catch (error) {
        res.status(500).json({ error: "Error al guardar la notificación" });
    }
};

// 3. DELETE - Eliminar una notificación por ID
// Una empresa solo puede eliminar sus propias notificaciones: si se envía el
// empresaId, se verifica que la notificación le pertenezca antes de borrarla.
exports.eliminarNotificacion = (req, res) => {
    try {
        const { id } = req.params;
        const { empresaId } = req.query;

        const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
        const noti = (db.notificaciones || []).find(n => n.id === id);
        if (!noti) return res.status(404).json({ error: "La notificación no existe" });

        if (empresaId && noti.empresaId !== empresaId) {
            return res.status(403).json({ error: "No puedes eliminar notificaciones de otra empresa" });
        }

        const eliminado = NotificacionModel.eliminarPorId(id);
        if (!eliminado) return res.status(404).json({ error: "La notificación no existe" });
        res.status(200).json({ mensaje: "Notificación eliminada con éxito" });
    } catch (error) {
        res.status(500).json({ error: "Error al eliminar la notificación" });
    }
};

// 4. DELETE - Limpiar toda la bandeja
exports.limpiarBandeja = (req, res) => {
    try {
        NotificacionModel.vaciarBandeja();
        res.status(200).json({ mensaje: "Bandeja vaciada con éxito" });
    } catch (error) {
        res.status(500).json({ error: "Error al vaciar la bandeja" });
    }
};

// ==========================================
// Eliminar notificaciones (Estudiante)
//
// Las notificaciones son globales (todas las empresas las publican para todos
// los estudiantes). Para que un estudiante pueda "eliminar las que ya no quiera
// ver" sin afectar a los demás, se guarda por estudiante una lista de IDs
// ocultados (notificacionesEliminadas) y se filtran al consultarlas.
// ==========================================
const leerDB = () => JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
const guardarDB = (db) => fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));

// 5. GET /api/notificaciones/estudiante/:estudianteId
// Devuelve las notificaciones visibles para el estudiante (sin las que ocultó).
exports.obtenerNotificacionesEstudiante = (req, res) => {
    try {
        const { estudianteId } = req.params;
        const db = leerDB();

        const notificaciones = db.notificaciones || [];
        const estudiante = (db.estudiantes || []).find(e => e.id === estudianteId);
        const ocultadas = (estudiante && estudiante.notificacionesEliminadas) || [];

        const visibles = notificaciones.filter(n => !ocultadas.includes(n.id));
        res.status(200).json(visibles);
    } catch (error) {
        res.status(500).json({ error: 'Error al leer las notificaciones' });
    }
};

// 6. DELETE /api/notificaciones/estudiante/:estudianteId/:notiId
// Oculta una notificación únicamente para ese estudiante.
exports.eliminarNotificacionEstudiante = (req, res) => {
    try {
        const { estudianteId, notiId } = req.params;
        const db = leerDB();

        const estudiante = (db.estudiantes || []).find(e => e.id === estudianteId);
        if (!estudiante) {
            return res.status(404).json({ error: 'Estudiante no encontrado' });
        }

        if (!Array.isArray(estudiante.notificacionesEliminadas)) {
            estudiante.notificacionesEliminadas = [];
        }

        if (!estudiante.notificacionesEliminadas.includes(notiId)) {
            estudiante.notificacionesEliminadas.push(notiId);
            guardarDB(db);
        }

        res.status(200).json({ mensaje: 'Notificación eliminada de tu bandeja' });
    } catch (error) {
        res.status(500).json({ error: 'Error al eliminar la notificación' });
    }
};