#!/usr/bin/env node
// Escribe el menú (navbar + menú móvil) y el pie de página directamente en el
// HTML de cada página, usando la misma lógica de scripts/shared-layout.js.
//
// Por qué: el menú se armaba solo con JavaScript al abrir la página. Google a
// veces espera a que se arme, pero muchos buscadores con IA (ChatGPT,
// Perplexity, etc.) leen el HTML tal como llega y no veían los enlaces del
// menú. Con este paso el HTML ya trae el menú escrito. En el navegador,
// shared-layout.js lo vuelve a generar igual (o en la versión del país que
// eligió la persona), así que para el visitante no cambia nada.
//
// Uso: node scripts/prerender-layout.js
// Se corre solo en el despliegue (deploy-pages.yml) y conviene correrlo
// también antes de un commit que cambie shared-layout.js o agregue páginas.

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const rootDir = path.resolve(__dirname, "..");
const siteOrigin = "https://clickie.io";
const layoutSource = fs.readFileSync(path.join(rootDir, "scripts", "shared-layout.js"), "utf8");
const layoutScript = new vm.Script(layoutSource, { filename: "shared-layout.js" });
const SHELLS = ["mobile-menu", "navbar", "footer"];
const SKIP_DIRS = new Set([".git", "node_modules", "apps-script", "content"]);

function cleanPath(relativePath) {
  return relativePath
    .replace(/(^|\/)index\.html$/, "$1")
    .replace(/\.html$/, "");
}

function walk(dir, files) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) {
      return;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, files);
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      files.push(fullPath);
    }
  });
  return files;
}

function memoryStorage() {
  const data = {};
  return {
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => { data[key] = String(value); },
    removeItem: (key) => { delete data[key]; }
  };
}

// Ejecuta shared-layout.js como si la página se abriera por primera vez en
// clickie.io (sin país guardado) y devuelve el HTML que inyectaría.
function renderShells(relativePath, scriptSrc) {
  const pageUrl = `${siteOrigin}/${cleanPath(relativePath)}`;
  const fileUrl = `${siteOrigin}/${relativePath}`;
  const captured = {};
  const location = new URL(pageUrl);

  const fakeElement = () => ({
    setAttribute() {}, appendChild() {}, addEventListener() {},
    classList: { add() {}, remove() {} }, style: { setProperty() {} }
  });

  const document = {
    currentScript: { src: new URL(scriptSrc, fileUrl).href },
    head: fakeElement(),
    body: fakeElement(),
    referrer: "",
    title: "",
    createElement: fakeElement,
    querySelector: () => null,
    addEventListener() {},
    querySelectorAll(selector) {
      const match = selector.match(/data-site-shell="([^"]+)"/);
      if (!match) {
        return [];
      }
      const name = match[1];
      return [{
        set outerHTML(markup) { captured[name] = markup; }
      }];
    }
  };

  const window = {
    location: {
      href: location.href,
      hostname: location.hostname,
      pathname: location.pathname,
      search: "",
      hash: "",
      origin: location.origin,
      replace() { throw new Error(`Redirección inesperada en ${relativePath}`); }
    },
    localStorage: memoryStorage(),
    sessionStorage: memoryStorage(),
    addEventListener() {},
    setTimeout() {}
  };

  const context = {
    window, document, URL, Intl, Set, JSON, Object, Math, Date, String, Array,
    console
  };
  context.window.document = document;
  // El script usa "window.x" y también globales sueltos (document, URL...).
  Object.setPrototypeOf(context.window, context);
  vm.createContext(context);
  layoutScript.runInContext(context);
  return captured;
}

function rootRelative(markup) {
  return markup.split(`${siteOrigin}/`).join("/");
}

function withShellAttribute(markup, name) {
  return markup.replace(/^(\s*<[a-zA-Z]+)/, `$1 data-site-shell="${name}"`);
}

function main() {
  const files = walk(rootDir, []);
  let updated = 0;

  files.forEach((fullPath) => {
    const relativePath = path.relative(rootDir, fullPath).split(path.sep).join("/");
    let html = fs.readFileSync(fullPath, "utf8");
    const scriptMatch = html.match(/<script[^>]+src="([^"]*scripts\/shared-layout\.js)"/);

    if (!scriptMatch || !/data-site-shell="/.test(html)) {
      return;
    }

    const shells = renderShells(relativePath, scriptMatch[1]);
    const original = html;

    SHELLS.forEach((name) => {
      if (!shells[name]) {
        return;
      }
      const block = `<!-- site-shell:${name} (generado por scripts/prerender-layout.js: no editar aquí) -->\n`
        + withShellAttribute(rootRelative(shells[name]), name)
        + `\n<!-- /site-shell:${name} -->`;
      const generated = new RegExp(`<!-- site-shell:${name} [^>]*-->[\\s\\S]*?<!-- /site-shell:${name} -->`);
      const placeholder = new RegExp(`<div data-site-shell="${name}"></div>`);

      if (generated.test(html)) {
        html = html.replace(generated, () => block);
      } else if (placeholder.test(html)) {
        html = html.replace(placeholder, () => block);
      }
    });

    if (html !== original) {
      fs.writeFileSync(fullPath, html);
      updated += 1;
    }
  });

  console.log(`Menú y pie escritos en ${updated} páginas.`);
}

main();
