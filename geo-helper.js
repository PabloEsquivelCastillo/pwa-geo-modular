/* Utilidades reutilizables de geolocalización. */
(function (global) {
  'use strict';

  function traducirErrorGeolocalizacion(error) {
    switch (error && error.code) {
      case 1:
        return 'Permiso de ubicación denegado. Puedes elegir tu zona manualmente o reactivar el permiso en la configuración del sitio.';
      case 2:
        return 'No fue posible determinar tu ubicación. Revisa la señal GPS o Wi-Fi, o elige tu zona manualmente.';
      case 3:
        return 'Se agotó el tiempo de espera. Puedes elegir tu zona manualmente o volver a intentarlo con precisión estándar.';
      default:
        return 'Ocurrió un error inesperado al consultar la ubicación. Puedes elegir tu zona manualmente.';
    }
  }

  function obtenerUbicacionActual(opcionesPersonalizadas) {
    var opciones = Object.assign({
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 30000
    }, opcionesPersonalizadas || {});

    return new Promise(function (resolve, reject) {
      if (!global.navigator || !('geolocation' in global.navigator)) {
        reject(new Error('Este navegador no soporta la API de geolocalización. Puedes elegir tu zona manualmente.'));
        return;
      }

      global.navigator.geolocation.getCurrentPosition(function (posicion) {
        resolve({
          latitud: posicion.coords.latitude,
          longitud: posicion.coords.longitude,
          precisionMetros: Math.round(posicion.coords.accuracy),
          timestamp: posicion.timestamp
        });
      }, function (error) {
        reject(new Error(traducirErrorGeolocalizacion(error)));
      }, opciones);
    });
  }

  function consultarEstadoPermisoGeo() {
    if (!global.navigator || !('permissions' in global.navigator)) {
      return Promise.resolve('prompt');
    }
    return global.navigator.permissions.query({ name: 'geolocation' })
      .then(function (resultado) { return resultado.state; })
      .catch(function () { return 'prompt'; });
  }

  global.obtenerUbicacionActual = obtenerUbicacionActual;
  global.consultarEstadoPermisoGeo = consultarEstadoPermisoGeo;
})(typeof window !== 'undefined' ? window : this);
