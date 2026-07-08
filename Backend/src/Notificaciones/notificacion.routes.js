const express = require('express');
const router = express.Router();
const notificacionController = require('./notificacion.controller');

// ==========================================
// RUTAS - ÉPICA: GESTIONAR NOTIFICACIONES
// ==========================================

router.get('/', notificacionController.getNotificaciones);
router.post('/', notificacionController.crearNotificacion);
router.delete('/:id', notificacionController.eliminarNotificacion);
router.delete('/', notificacionController.limpiarBandeja);

// Notificaciones del estudiante (bandeja individual)
router.get('/estudiante/:estudianteId', notificacionController.obtenerNotificacionesEstudiante);
router.delete('/estudiante/:estudianteId/:notiId', notificacionController.eliminarNotificacionEstudiante);

module.exports = router;