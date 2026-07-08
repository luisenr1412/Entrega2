const fs = require('fs');
const path = require('path');
const PerfilModel = require('./perfil.model');

const dbPath = path.join(__dirname, '../../database.json');
const leerDB = () => JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
const guardarDB = (db) => fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));

// Campos que el estudiante puede editar desde su perfil.
// La carrera y la sede NO son editables (son datos fijos de su inscripción),
// y el correo institucional y el id tampoco se pueden cambiar desde aquí.
// La contraseña se maneja aparte porque requiere validación de longitud.
const CAMPOS_EDITABLES_ESTUDIANTE = [
    'nombre', 'apellido', 'telefono', 'semestre', 'habilidades'
];

const obtenerPerfil = async (req, res) => {
    try {
        // Si viene un id de estudiante lo usamos, si no devolvemos el perfil genérico
        const estudianteId = req.query.id;
        const perfil = await PerfilModel.obtenerPerfilDeDB(estudianteId);
        res.status(200).json(perfil);
    } catch (error) {
        res.status(500).json({ error: error });
    }
};

// PUT /api/perfil/estudiante/:id -> Editar perfil del estudiante
const editarPerfilEstudiante = (req, res) => {
    try {
        const { id } = req.params;
        const db = leerDB();

        const estudiante = (db.estudiantes || []).find(e => e.id === id);
        if (!estudiante) {
            return res.status(404).json({ error: 'Estudiante no encontrado' });
        }

        CAMPOS_EDITABLES_ESTUDIANTE.forEach(campo => {
            if (req.body[campo] !== undefined) {
                estudiante[campo] = req.body[campo];
            }
        });

        // Cambio de contraseña (opcional): solo si viene una nueva contraseña.
        if (req.body.password !== undefined && req.body.password !== '') {
            estudiante.password = req.body.password;
        }

        guardarDB(db);

        const { password, ...perfilSinPassword } = estudiante;
        res.status(200).json({ mensaje: 'Perfil actualizado con éxito', perfil: perfilSinPassword });
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar el perfil' });
    }
};

// DELETE /api/perfil/estudiante/:id -> Eliminar perfil del estudiante
const eliminarPerfilEstudiante = (req, res) => {
    try {
        const { id } = req.params;
        const db = leerDB();

        if (!Array.isArray(db.estudiantes)) db.estudiantes = [];
        const existe = db.estudiantes.some(e => e.id === id);
        if (!existe) {
            return res.status(404).json({ error: 'Estudiante no encontrado' });
        }

        db.estudiantes = db.estudiantes.filter(e => e.id !== id);
        guardarDB(db);

        res.status(200).json({ mensaje: 'Perfil de estudiante eliminado con éxito' });
    } catch (error) {
        res.status(500).json({ error: 'Error al eliminar el perfil' });
    }
};

// GET /api/perfil/empresa/:id -> Obtener perfil de la empresa (sin contraseña)
const obtenerPerfilEmpresa = (req, res) => {
    try {
        const { id } = req.params;
        const db = leerDB();

        const empresa = (db.empresas || []).find(e => e.id === id);
        if (!empresa) {
            return res.status(404).json({ error: 'Empresa no encontrada' });
        }

        const { password, ...empresaSinPassword } = empresa;
        res.status(200).json(empresaSinPassword);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener el perfil de la empresa' });
    }
};

// DELETE /api/perfil/empresa/:id -> Eliminar perfil de la empresa
// Se eliminan también sus vacantes y las postulaciones asociadas a ellas.
const eliminarPerfilEmpresa = (req, res) => {
    try {
        const { id } = req.params;
        const db = leerDB();

        if (!Array.isArray(db.empresas)) db.empresas = [];
        const existe = db.empresas.some(e => e.id === id);
        if (!existe) {
            return res.status(404).json({ error: 'Empresa no encontrada' });
        }

        // Vacantes de la empresa que se van a eliminar
        const idsVacantes = (db.pasantias || [])
            .filter(v => v.empresaId === id)
            .map(v => v.id);

        db.empresas = db.empresas.filter(e => e.id !== id);
        if (Array.isArray(db.pasantias)) {
            db.pasantias = db.pasantias.filter(v => v.empresaId !== id);
        }
        if (Array.isArray(db.postulaciones)) {
            db.postulaciones = db.postulaciones.filter(p => !idsVacantes.includes(p.pasantiaId));
        }
        // También se eliminan las notificaciones publicadas por la empresa
        if (Array.isArray(db.notificaciones)) {
            db.notificaciones = db.notificaciones.filter(n => n.empresaId !== id);
        }

        guardarDB(db);
        res.status(200).json({ mensaje: 'Perfil de empresa eliminado con éxito' });
    } catch (error) {
        res.status(500).json({ error: 'Error al eliminar el perfil de la empresa' });
    }
};

module.exports = {
    obtenerPerfil,
    editarPerfilEstudiante,
    eliminarPerfilEstudiante,
    obtenerPerfilEmpresa,
    eliminarPerfilEmpresa
};