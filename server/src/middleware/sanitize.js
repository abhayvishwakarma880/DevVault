// Strips Mongo operator injection ({"$gt": ""}, "a.b") from request bodies.
const clean = (o) => {
  if (Array.isArray(o)) return o.map(clean);
  if (o && typeof o === 'object') {
    for (const k of Object.keys(o)) {
      if (k.startsWith('$') || k.includes('.')) delete o[k];
      else o[k] = clean(o[k]);
    }
  }
  return o;
};
export const sanitize = (req, _res, next) => { clean(req.body); next(); };
