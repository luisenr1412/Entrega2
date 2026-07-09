const fs = require('fs');
const path = require('path');
const PostulacionModel = require('./postulacion.model');

const dbPath = path.join(__dirname, '../../database.json');
const leerDB = () => JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
const guardarDB = (db) => fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));

exports.getPostulaciones = (req, res) => {
    try {
        const postulaciones = PostulacionModel.obtenerTodas();
        res.status(200).json(postulaciones);
    } catch (error) {
        res.status(500).json({ error: "Error al obtener las postulaciones" });
    }
};

// DELETE /api/postulaciones/:id -> Retirar (eliminar) una postulación del estudiante
exports.retirarPostulacion = (req, res) => {
    try {
        const { id } = req.params;
        const db = leerDB();

        if (!Array.isArray(db.postulaciones)) db.postulaciones = [];

        const postulacion = db.postulaciones.find(p => p.id === id);
        if (!postulacion) {
            return res.status(404).json({ error: 'La postulación no existe' });
        }

        db.postulaciones = db.postulaciones.filter(p => p.id !== id);

        // Reflejar en la pasantía que el estudiante ya no está aplicado,
        // para que pueda volver a postularse si lo desea.
        if (Array.isArray(db.pasantias)) {
            const pasantia = db.pasantias.find(p => p.id === postulacion.pasantiaId);
            if (pasantia) pasantia.aplicado = false;
        }

        guardarDB(db);
        res.status(200).json({ mensaje: 'Postulación retirada con éxito' });
    } catch (error) {
        res.status(500).json({ error: 'Error al retirar la postulación' });
    }
};

// GET /api/postulaciones/empresa/:empresaId
// Devuelve las postulaciones hechas a las vacantes de una empresa, enriquecidas
// con el perfil del estudiante postulante (para "Ver perfil de postulantes").
exports.obtenerPostulantesPorEmpresa = (req, res) => {
    try {
        const { empresaId } = req.params;
        const db = leerDB();

        const pasantias = db.pasantias || [];
        const postulaciones = db.postulaciones || [];
        const estudiantes = db.estudiantes || [];

        // IDs de las vacantes que pertenecen a esta empresa
        const idsVacantesEmpresa = pasantias
            .filter(v => v.empresaId === empresaId)
            .map(v => v.id);

        const postulantes = postulaciones
            .filter(p => idsVacantesEmpresa.includes(p.pasantiaId))
            .map(p => {
                // Buscar el perfil del estudiante (si la postulación lo referencia)
                let estudiante = null;
                if (p.estudianteId) {
                    estudiante = estudiantes.find(e => e.id === p.estudianteId) || null;
                }

                let perfil = null;
                if (estudiante) {
                    // Se excluyen contraseña, campos internos y el CV completo (pesado):
                    // solo se indica si tiene CV; la empresa lo descarga bajo demanda.
                    const { password, notificacionesEliminadas, cv, ...datosPublicos } = estudiante;
                    perfil = { ...datosPublicos, tieneCv: !!cv };
                }

                const vacante = pasantias.find(v => v.id === p.pasantiaId);

                return {
                    postulacionId: p.id,
                    pasantiaId: p.pasantiaId,
                    pasantia: p.pasantia || (vacante ? vacante.titulo : ''),
                    fecha: p.fecha,
                    estado: p.estado,
                    // Datos del postulante (null si es una postulación heredada sin estudianteId)
                    estudianteId: p.estudianteId || null,
                    perfil
                };
            });

        res.status(200).json(postulantes);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener la lista de postulantes' });
    }
};