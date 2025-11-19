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
  this._div.innerHTML = '<h4>Vejiga + hospitales</h4>' +
    (props
      ? '<b>' + props.NCANTON + '</b><br/>' +
        'Tasa vejiga: ' + Number(props.TASA_TUM_1).toFixed(2)
      : 'Pase el mouse sobre un cantón');
};

info.addTo(map);

// =======================
// 3. Colores por rangos (10–25)
//  AJUSTA si en tu tabla cambian estos valores
// =======================
function getColor(d) {
  // 10–25 en escala morado fuerte (bien marcado)
  return d > 22 ? '#4a1486' :   // morado muy oscuro
         d > 19 ? '#6a1b9a' :   // morado intenso
         d > 16 ? '#8e24aa' :   // violeta
         d > 13 ? '#ab47bc' :   // lila fuerte
         d > 10 ? '#ce93d8' :   // lila claro
                   '#f3e5f5';   // casi blanco lila
}

function style(feature) {
  var tasa = Number(feature.properties.TASA_TUM_1);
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
// 5. Cargar cantones de alta vejiga
// =======================
fetch('data/cantones_alta_tumV.geojson')
  .then(function (response) { return response.json(); })
  .then(function (data) {
    geojson = L.geoJson(data, {
      style: style,
      onEachFeature: onEachFeature
    }).addTo(map);

    map.fitBounds(geojson.getBounds());
  })
  .catch(function (err) {
    console.error('Error cargando cantones_alta_tumV.geojson', err);
  });

// =======================
// 6. Cargar hospitales y clínicas
// =======================

// OJO: revisa cómo se llama el campo de nombre en tu GeoJSON.
// Probablemente es "NOMBRE" o "nombre". Cámbialo en el popup si es distinto.
function crearCapaHospitales() {
  fetch('data/hospitales_clinicas_zona_vejiga.geojson')
    .then(function (response) { return response.json(); })
    .then(function (data) {
      L.geoJson(data, {
        pointToLayer: function (feature, latlng) {
          return L.circleMarker(latlng, {
            radius: 5,
            fillColor: '#ff7800',
            color: '#ffffff',
            weight: 1,
            opacity: 1,
            fillOpacity: 0.9
          });
        },
        onEachFeature: function (feature, layer) {
          var props = feature.properties || {};
          var nombre = props.NOMBRE || props.nombre || 'Hospital/Clínica';
          var canton = props.NCANTON || props.canton || '';
          layer.bindPopup(
            '<b>' + nombre + '</b><br/>' +
            (canton ? 'Cantón: ' + canton + '<br/>' : '') +
            'Incidencia alta de tumores de vejiga'
          );
        }
      }).addTo(map);
    })
    .catch(function (err) {
      console.error('Error cargando hospitales_clinicas_zona_vejiga.geojson', err);
    });
}

crearCapaHospitales();

// =======================
// 7. Leyenda
// =======================
var legend = L.control({ position: 'bottomright' });

legend.onAdd = function () {
  var div = L.DomUtil.create('div', 'legend'),
      grades = [10, 13, 16, 19, 22, 25],
      labels = [],
      from, to;

  for (var i = 0; i < grades.length; i++) {
    from = grades[i];
    to = grades[i + 1];

    labels.push(
      '<i style="background:' + getColor(from + 0.01) + '"></i> ' +
      from + (to ? '&ndash;' + to : '+')
    );
  }

  div.innerHTML = '<h4>Tasa por 100 000</h4>' + labels.join('<br>');
  return div;
};

legend.addTo(map);