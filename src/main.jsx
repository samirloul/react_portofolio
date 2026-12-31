if (/^\/games\/?$/.test(location.pathname)) {
  import("./bears.mjs");
} else {
  import("./portfolio.jsx");
}
