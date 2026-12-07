// Lightweight navigation primitives for tests that only need to render screens.
// Production uses @react-navigation/stack; this module is Jest-only.
const React = require('react');

function Navigator({ children }) {
  return React.createElement(React.Fragment, null, children);
}

function Screen() {
  return null;
}

module.exports = {
  createNativeStackNavigator: () => ({ Navigator, Screen }),
};
