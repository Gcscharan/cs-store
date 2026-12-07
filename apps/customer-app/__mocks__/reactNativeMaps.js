const React = require('react');

function MapView(props) {
  return React.createElement('View', props, props.children);
}
function Marker() { return null; }

module.exports = {
  __esModule: true,
  default: MapView,
  Marker,
  PROVIDER_GOOGLE: 'google',
};
