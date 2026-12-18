/**
 * SVGO settings for the illustration set (npm run optimise:svg). Precision 2 is
 * visually lossless at the sizes we draw; SVGO 4 keeps viewBox by default.
 */
const config = {
  multipass: true,
  floatPrecision: 2,
  plugins: ["preset-default"],
};

export default config;
