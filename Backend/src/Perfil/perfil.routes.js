const express = require('express');
const router = express.Router();
const perfilController = require('./perfil.controller');

router.get('/', perfilController.obtenerPerfil);

// Perfil del estudiante
router.put('/estudiante/:id',    perfilController.editarPerfilEstudiante);
router.delete('/estudiante/:id', perfilController.eliminarPerfilEstudiante);

// Perfil de la empresa
router.get('/empresa/:id',    perfilController.obtenerPerfilEmpresa);
router.delete('/empresa/:id', perfilController.eliminarPerfilEmpresa);

module.exports = router;