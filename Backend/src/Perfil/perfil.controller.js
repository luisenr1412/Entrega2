const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const heicConvert = require('heic-convert');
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

// PUT /api/perfil/estudiante/:id/cv -> Guardar/actualizar/eliminar el CV (PDF)
const actualizarCvEstudiante = (req, res) => {
    try {
        const { id } = req.params;
        const { cv, cvNombre } = req.body;
        const db = leerDB();

        const estudiante = (db.estudiantes || []).find(e => e.id === id);
        if (!estudiante) {
            return res.status(404).json({ error: 'Estudiante no encontrado' });
        }

        estudiante.cv = cv || '';
        estudiante.cvNombre = cv ? (cvNombre || 'cv.pdf') : '';
        guardarDB(db);

        res.status(200).json({ mensaje: 'CV actualizado', cvNombre: estudiante.cvNombre });
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar el CV' });
    }
};

// GET /api/perfil/estudiante/:id/cv -> Obtener el CV bajo demanda (para la empresa)
const obtenerCvEstudiante = (req, res) => {
    try {
        const { id } = req.params;
        const db = leerDB();

        const estudiante = (db.estudiantes || []).find(e => e.id === id);
        if (!estudiante) {
            return res.status(404).json({ error: 'Estudiante no encontrado' });
        }

        res.status(200).json({ cv: estudiante.cv || '', cvNombre: estudiante.cvNombre || '' });
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener el CV' });
    }
};

// PUT /api/perfil/estudiante/:id/foto -> Guardar/actualizar la foto de perfil
const actualizarFotoEstudiante = (req, res) => {
    try {
        const { id } = req.params;
        const { foto } = req.body;
        const db = leerDB();

        const estudiante = (db.estudiantes || []).find(e => e.id === id);
        if (!estudiante) {
            return res.status(404).json({ error: 'Estudiante no encontrado' });
        }

        estudiante.foto = foto || '';
        guardarDB(db);

        const { password, ...perfilSinPassword } = estudiante;
        res.status(200).json({ mensaje: 'Foto de perfil actualizada', perfil: perfilSinPassword });
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar la foto de perfil' });
    }
};

// PUT /api/perfil/empresa/:id/foto -> Guardar/actualizar la foto de perfil
const actualizarFotoEmpresa = (req, res) => {
    try {
        const { id } = req.params;
        const { foto } = req.body;
        const db = leerDB();

        const empresa = (db.empresas || []).find(e => e.id === id);
        if (!empresa) {
            return res.status(404).json({ error: 'Empresa no encontrada' });
        }

        empresa.foto = foto || '';
        guardarDB(db);

        const { password, ...empresaSinPassword } = empresa;
        res.status(200).json({ mensaje: 'Foto de perfil actualizada', perfil: empresaSinPassword });
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar la foto de perfil' });
    }
};

// POST /api/perfil/convertir-heic -> Convierte una imagen HEIC/HEIF a JPEG
// Los navegadores no decodifican HEIC (formato del iPhone); aquí se usa
// libvips/libheif nativo (sharp) que sí soporta los HEIC modernos.
const convertirHeic = async (req, res) => {
    try {
        const { data } = req.body;
        if (!data) {
            return res.status(400).json({ error: 'No se recibió la imagen.' });
        }
        // Acepta base64 puro o data URL (data:image/heic;base64,...)
        const base64 = data.includes(',') ? data.split(',')[1] : data;
        const buffer = Buffer.from(base64, 'base64');

        // heic-convert (libheif-js) decodifica los HEIC en mosaico del iPhone
        const jpegBuffer = await heicConvert({ buffer, format: 'JPEG', quality: 0.9 });

        // sharp reduce la resolución para no enviar una imagen enorme al navegador
        const reducido = await sharp(jpegBuffer)
            .rotate()
            .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
            .jpeg({ quality: 88 })
            .toBuffer();

        const dataUrl = 'data:image/jpeg;base64,' + reducido.toString('base64');
        res.status(200).json({ foto: dataUrl });
    } catch (error) {
        console.error('Error convirtiendo HEIC:', error);
        res.status(500).json({ error: 'No se pudo convertir la imagen HEIC.' });
    }
};

module.exports = {
    obtenerPerfil,
    editarPerfilEstudiante,
    eliminarPerfilEstudiante,
    obtenerPerfilEmpresa,
    eliminarPerfilEmpresa,
    actualizarFotoEstudiante,
    actualizarFotoEmpresa,
    actualizarCvEstudiante,
    obtenerCvEstudiante,
    convertirHeic
};