(function () {
  'use strict';

  var requestButton = document.getElementById('request-location');
  var manualPanel = document.getElementById('manual-panel');
  var prePermission = document.getElementById('pre-permission');
  var result = document.getElementById('location-result');
  var feedback = document.getElementById('feedback');
  var confirmButton = document.getElementById('confirm-location');
  var cancelButton = document.getElementById('cancel-location');
  var zoneForm = document.getElementById('zone-form');
  var zoneSelect = document.getElementById('zone');

  function showFeedback(message, kind) {
    feedback.textContent = message;
    feedback.className = 'feedback' + (kind ? ' ' + kind : '');
    feedback.hidden = false;
  }

  function showManual(message) {
    manualPanel.hidden = false;
    if (message) showFeedback(message, 'warning');
  }

  function clearResult() {
    result.hidden = true;
    result.textContent = '';
  }

  function renderLocation(location) {
    var highPrecision = location.precisionMetros < 30;
    result.replaceChildren();

    var heading = document.createElement('h2');
    heading.textContent = 'Ubicación obtenida';
    var badge = document.createElement('p');
    badge.className = 'accuracy-badge ' + (highPrecision ? 'high' : 'approximate');
    badge.textContent = (highPrecision ? 'Precisión GPS alta' : 'Ubicación aproximada (Wi-Fi / IP)') + ' · margen de error: ' + location.precisionMetros + ' m';
    var coordinates = document.createElement('p');
    coordinates.textContent = 'Latitud: ' + location.latitud.toFixed(6) + ' · Longitud: ' + location.longitud.toFixed(6);
    var explanation = document.createElement('p');
    explanation.className = 'muted';
    explanation.textContent = 'La precisión es un radio estimado; puede variar según el dispositivo, la señal y el entorno.';

    result.append(heading, badge, coordinates, explanation);
    result.hidden = false;
    manualPanel.hidden = true;
    feedback.hidden = true;
  }

  function requestPosition(options) {
    clearResult();
    requestButton.disabled = true;
    confirmButton.disabled = true;
    showFeedback('Buscando ubicación… En equipos sin GPS puede tardar unos segundos.', 'loading');

    obtenerUbicacionActual(options || {})
      .then(renderLocation)
      .catch(function (error) {
        showManual(error.message);
      })
      .then(function () {
        requestButton.disabled = false;
        confirmButton.disabled = false;
      });
  }

  requestButton.addEventListener('click', function () {
    clearResult();
    showFeedback('Revisando el permiso de ubicación…', 'loading');
    consultarEstadoPermisoGeo().then(function (state) {
      if (state === 'granted') {
        // La lectura ocurre dentro del flujo iniciado por este clic, requisito importante en iOS.
        requestPosition({ enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
      } else if (state === 'denied') {
        showManual('El permiso está bloqueado para este sitio. Actívalo en la configuración de permisos del navegador; en iPhone revisa por separado Safari y la app instalada en inicio.');
      } else {
        feedback.hidden = true;
        prePermission.hidden = false;
        prePermission.focus();
      }
    }).catch(function () {
      // Si la consulta de permisos falla, se presenta el consentimiento contextual.
      feedback.hidden = true;
      prePermission.hidden = false;
      prePermission.focus();
    });
  });

  confirmButton.addEventListener('click', function () {
    prePermission.hidden = true;
    // Un clic separado del usuario dispara la API nativa (compatible con Safari/iOS).
    requestPosition({ enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
  });

  cancelButton.addEventListener('click', function () {
    prePermission.hidden = true;
    showManual('Puedes continuar sin compartir tu ubicación.');
  });

  zoneForm.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!zoneSelect.value) {
      showFeedback('Selecciona una zona para continuar.', 'warning');
      return;
    }
    clearResult();
    showFeedback('Zona seleccionada manualmente: ' + zoneSelect.options[zoneSelect.selectedIndex].text + '.', 'success');
  });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {
        // La aplicación sigue funcionando aunque el navegador no permita instalar el SW.
      });
    });
  }
})();
