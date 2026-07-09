const express = require('express');
const router = express.Router();
const perfilController = require('./perfil.controller');

router.get('/', perfilController.obtenerPerfil);

// Conversión de imágenes HEIC/HEIF a JPEG (fotos de iPhone)
router.post('/convertir-heic', perfilController.convertirHeic);

// Perfil del estudiante
router.put('/estudiante/:id',      perfilController.editarPerfilEstudiante);
router.put('/estudiante/:id/foto', perfilController.actualizarFotoEstudiante);
router.get('/estudiante/:id/cv',   perfilController.obtenerCvEstudiante);
router.put('/estudiante/:id/cv',   perfilController.actualizarCvEstudiante);
router.delete('/estudiante/:id',   perfilController.eliminarPerfilEstudiante);

// Perfil de la empresa
router.get('/empresa/:id',      perfilController.obtenerPerfilEmpresa);
router.put('/empresa/:id/foto', perfilController.actualizarFotoEmpresa);
router.delete('/empresa/:id',   perfilController.eliminarPerfilEmpresa);

module.exports = router;