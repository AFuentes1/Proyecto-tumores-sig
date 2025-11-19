// =======================
// 1. Crear mapa base
// =======================
var map = L.map('map').setView([9.8, -84], 7);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap'
}).addTo(map);

// =======================
// 2. Control de información
// =======================
var info = L.control();

info.onAdd = function () {
  this._div = L.DomUtil.create('div', 'info');
  this.update();
  return this._div;
};

info.update = function (props) {
  this._div.innerHTML = '<h4>Tumores de vejiga</h4>' +
    (props
      ? '<b>' + props.NCANTON + '</b><br/>' +
        'Tasa: ' + Number(props.TASA_TUM_1).toFixed(2)
      : 'Pase el mouse sobre un cantón');
};

info.addTo(map);

// =======================
// 3. Colores por rangos
// (ajusta los cortes a tu min/max de TASA_TUM_1)
// =======================
function getColor(d) {
  return d > 22 ? '#08306b' :
         d > 19 ? '#08519c' :
         d > 16 ? '#2171b5' :
         d > 13 ? '#4292c6' :
         d > 10 ? '#6baed6' :
         d > 0  ? '#c6dbef' :
                  '#eff3ff';
}

function style(feature) {
  var tasa = Number(feature.properties.TASA_TUM_1); // campo de vejiga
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
// 4. Interacción: hover y zoom
// =======================
var geojson; // para poder resetear estilos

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
// 5. Cargar GeoJSON de cantones con alta vejiga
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
// 6. Leyenda
// =======================
var legend = L.control({ position: 'bottomright' });

legend.onAdd = function () {
  var div = L.DomUtil.create('div', 'legend'),
      // mismos cortes que en getColor (ajústalos si cambias arriba)
      grades = [0, 10, 13, 16, 19, 22, 25],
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