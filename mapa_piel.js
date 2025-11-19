// 1. Crear mapa centrado en Costa Rica
var map = L.map('map').setView([9.8, -84], 7);

// 2. Agregar fondo (OSM)
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap'
}).addTo(map);

// 3. Control de información (recuadro arriba a la derecha)
var info = L.control();

info.onAdd = function () {
  this._div = L.DomUtil.create('div', 'info');
  this.update();
  return this._div;
};

// Cambia "TASA_PIEL" por el nombre del campo
info.update = function (props) {
  this._div.innerHTML = '<h4>Tumores de piel</h4>' +
    (props
      ? '<b>' + props.NCANTON + '</b><br/>' +
        'Tasa: ' + Number(props.TASA_TUM_0).toFixed(2)
      : 'Pase el mouse sobre un cantón');
};

info.addTo(map);

// 4. Función de colores según la tasa
function getColor(d) {
  // Ajusta los rangos a tus datos
  return d > 135 ? '#800026' :
         d > 125 ? '#BD0026' :
         d > 115 ? '#E31A1C' :
         d > 105 ? '#FC4E2A' :
         d > 95 ? '#FD8D3C' :
         d > 81  ? '#FEB24C' :
         d > 0  ? '#FED976' :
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

// 5. Interacción: resaltar al pasar el mouse
function highlightFeature(e) {
  var layer = e.target;

  layer.setStyle({
    weight: 2,
    color: '#666',
    dashArray: '',
    fillOpacity: 0.9
  });

  layer.bringToFront();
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

// 6. Cargar el GeoJSON
var geojson;

fetch('data/cantones_alta_tumP.geojson')
  .then(response => response.json())
  .then(data => {
    geojson = L.geoJson(data, {
      style: style,
      onEachFeature: onEachFeature
    }).addTo(map);

    map.fitBounds(geojson.getBounds());
  });

// 7. Leyenda
var legend = L.control({ position: 'bottomright' });

legend.onAdd = function () {
  var div = L.DomUtil.create('div', 'legend'),
      grades = [0, 81, 95, 105, 115, 125, 135,145],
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