const callbackName = /^on[A-Z]/;

const isShorthandCallback = property =>
  [
    property.type === "Property",
    property.shorthand,
    callbackName.test(property.key?.name ?? "")
  ].every(Boolean);

export const isCallbackShorthandObject = node =>
  [node.properties.length > 0, node.properties.every(isShorthandCallback)].every(Boolean);
