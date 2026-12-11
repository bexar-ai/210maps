// Map configuration for 210maps.
//
// Vector basemaps from CARTO plus Esri World Imagery for aerial context.

const BASEMAPS = [
  {
    url: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
    title: 'Light (Positron)',
  },
  {
    url: 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json',
    title: 'Streets (Voyager)',
  },
  {
    url: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
    title: 'Dark (Dark Matter)',
  },
  {
    title: 'Imagery (Esri)',
    raster: true,
    attribution: 'Esri, Maxar, Earthstar Geographics, and the GIS User Community',
    tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
  },
];

// Bexar County spans roughly [-98.81, 29.11] to [-98.12, 29.76].
//
// maxBounds caps how far the map can zoom out: the viewport may never be wider
// than the bounds. These bounds are wide enough that a 2560px map still shows
// the whole county at its minimum zoom. cooperativeGestures makes the page
// scroll past the map (Ctrl + wheel or two fingers move the map instead).
export const MAP_CONSTRAINTS = {
  center: [-98.4936, 29.4241],
  zoom: 10.5,
  minZoom: 8,
  maxZoom: 19,
  maxBounds: [[-100.6, 28.2], [-96.4, 30.7]],
  cooperativeGestures: true,
};

export default function configureBasemap() {
  return BASEMAPS;
}
