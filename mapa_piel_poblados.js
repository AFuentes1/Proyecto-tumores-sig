// =======================
// 1. Mapa base
// =======================
var map = L.map('map').setView([9.8, -84], 7);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap'
}).addTo(map);

// =======================
// 2. Control de información (cantones)
// =======================
var info = L.control();

info.onAdd = function () {
  this._div = L.DomUtil.create('div', 'info');
  this.update();
  return this._div;
};

info.update = function (props) {
  this._div.innerHTML = '<h4>Piel + poblados</h4>' +
    (props
      ? '<b>' + props.NCANTON + '</b><br/>' +
        'Tasa piel: ' + Number(props.TASA_TUM_0).toFixed(2)
      : 'Pase el mouse sobre un cantón');
};

info.addTo(map);

// =======================
// 3. Colores por rangos (piel 81–144)
// =======================
function getColor(d) {
  return d > 135 ? '#800026' :
         d > 125 ? '#BD0026' :
         d > 115 ? '#E31A1C' :
         d > 105 ? '#FC4E2A' :
         d > 95  ? '#FD8D3C' :
         d >= 81 ? '#FED976' :
                   '#FFEDA0';
}

function style(feature) {
  var tasa = Number(feature.properties.TASA_TUM_0);
  return {
    fillColor: getColor(tasa),
    weight: 1,
    opacity: 1,
    color: 'white',
    dashArray: '3',
    fillOpacity: 0.7
  };
}

// =======================
// 4. Interacción cantones
// =======================
var geojson;

function highlightFeature(e) {
  var layer = e.target;

  layer.setStyle({
    weight: 2,
    color: '#666',
    dashArray: '',
    fillOpacity: 0.9
  });

  if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
    layer.bringToFront();
  }

  info.update(layer.feature.properties);
}

function resetHighlight(e) {
  geojson.resetStyle(e.target);
  info.update();
}

function zoomToFeature(e) {
  map.fitBounds(e.target.getBounds());
}

function onEachFeature(feature, layer) {
  layer.on({
    mouseover: highlightFeature,
    mouseout: resetHighlight,
    click: zoomToFeature
  });
}

// =======================
// 5. Cargar cantones alta piel
// =======================
fetch('data/cantones_alta_tumP.geojson')
  .then(function (response) { return response.json(); })
  .then(function (data) {
    geojson = L.geoJson(data, {
      style: style,
      onEachFeature: onEachFeature
    }).addTo(map);

    map.fitBounds(geojson.getBounds());
  })
  .catch(function (err) {
    console.error('Error cargando cantones_alta_tumP.geojson', err);
  });

// =======================
// 6. Cargar poblados en zona de piel
// =======================

// En tu tabla de poblados viste campos como NOM_DIST / NOM_CANT.
// Ajusta el nombre si hace falta.
function crearCapaPoblados() {
  fetch('data/poblados_zona_pieal.geojson')
    .then(function (response) { return response.json(); })
    .then(function (data) {
      L.geoJson(data, {
        pointToLayer: function (feature, latlng) {
          return L.circleMarker(latlng, {
            radius: 4,
            fillColor: '#0000ff',   // azul fuerte para diferenciar de hospitales
            color: '#ffffff',
            weight: 1,
            opacity: 1,
            fillOpacity: 0.9
          });
        },
        onEachFeature: function (feature, layer) {
          var props = feature.properties || {};
          var nombre = props.NOM_DIST || props.NOMBRE || props.nombre || 'Poblado';
          var canton = props.NCANTON || props.NOM_CANT || props.canton || '';
          layer.bindPopup(
            '<b>' + nombre + '</b><br/>' +
            (canton ? 'Cantón: ' + canton + '<br/>' : '') +
            'Zona de alta incidencia de tumores de piel'
          );
        }
      }).addTo(map);
    })
    .catch(function (err) {
      console.error('Error cargando poblados_zona_pieal.geojson', err);
    });
}

crearCapaPoblados();

// =======================
// 7. Leyenda (igual que mapa de piel)
// =======================
var legend = L.control({ position: 'bottomright' });

legend.onAdd = function () {
  var div = L.DomUtil.create('div', 'legend'),
      grades = [81, 95, 105, 115, 125, 135, 145],
      labels = [],
      from, to;

  for (var i = 0; i < grades.length; i++) {
    from = grades[i];
    to = grades[i + 1];

    labels.push(
      '<i style="background:' + getColor(from + 0.1) + '"></i> ' +
      from + (to ? '&ndash;' + to : '+')
    );
  }

  div.innerHTML = '<h4>Tasa por 100 000</h4>' + labels.join('<br>');
  return div;
};

legend.addTo(map);