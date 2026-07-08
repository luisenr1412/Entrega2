const express = require('express');
const router = express.Router();
const postulacionController = require('./postulacion.controller');

// Ruta: GET /api/postulaciones
router.get('/', postulacionController.getPostulaciones);

// GET /api/postulaciones/empresa/:empresaId -> Ver lista y perfil de postulantes
router.get('/empresa/:empresaId', postulacionController.obtenerPostulantesPorEmpresa);

// DELETE /api/postulaciones/:id -> Retirar postulación
router.delete('/:id', postulacionController.retirarPostulacion);

module.exports = router;