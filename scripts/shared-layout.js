(function () {
  var currentScript = document.currentScript;
  var GA_MEASUREMENT_ID = "G-376CDN0NFM";
  var LUSHA_SITE_ID = "7707e229-9fa2-40a0-8df4-2aec42da5a52";

  if (!currentScript) {
    return;
  }

  // ─── Direcciones sin ".html" ──────────────────────────────────────
  // La dirección oficial de cada página no lleva ".html" (ni "index.html"
  // en la portada). GitHub Pages no permite redirecciones 301, así que quien
  // llegue por un enlace antiguo con ".html" se lleva aquí a la dirección
  // oficial. Solo en el dominio publicado, para no afectar pruebas locales.
  if (/^(www\.)?clickie\.io$/.test(window.location.hostname) && /\.html$/.test(window.location.pathname)) {
    var cleanLocation = window.location.pathname
      .replace(/(^|\/)index\.html$/, "$1")
      .replace(/\.html$/, "");
    window.location.replace(cleanLocation + window.location.search + window.location.hash);
    return;
  }

  var siteRootUrl = new URL("../", currentScript.src);
  var currentUrl = new URL(window.location.href);
  var ATTRIBUTION_STORAGE_KEY = "clickie_attribution";

  // ─── País del sitio ───────────────────────────────────────────────
  // Chile vive en la raíz y Perú bajo /pe/. Las páginas comunes (servicios,
  // cotiza, blog, guías, historias, nosotros, cómo funciona, textos legales) no tienen
  // versión por país: usan el último país que visitó la persona, para
  // que el menú, el CTA y los leads sigan en el país correcto.
  // También aceptan ?pais=pe / ?pais=cl (útil para enlaces de campañas).
  var COUNTRY_STORAGE_KEY = "clickie_country";
  var COUNTRIES = {
    cl: {
      code: "cl",
      label: "Chile",
      shortLabel: "CL",
      hreflang: "es-CL",
      flagClass: "metric-flag--chile",
      basePath: "",
      // null = todas las páginas existen en este país
      localPages: null,
      // null = se muestran todas las historias
      stories: null,
      footerCopy: "Ayudamos a empresas en Chile y Latinoamérica a optimizar su consumo energético, logrando ahorros reales y operaciones más sostenibles."
    },
    pe: {
      code: "pe",
      label: "Perú",
      shortLabel: "PE",
      hreflang: "es-PE",
      flagClass: "metric-flag--peru",
      basePath: "pe/",
      // Páginas que ya tienen versión peruana dentro de /pe/.
      // Agregar aquí cada página nueva (ej. "cotiza.html", "servicios/revision-facturas-electricas.html";
      // se anotan con .html, pero los enlaces se publican sin la extensión)
      // para que el menú y el CTA apunten a ella en vez de a la de Chile.
      localPages: ["index.html"],
      // Historias de clientes que también operan en Perú.
      stories: ["oxxo", "starbucks"],
      footerCopy: "Ayudamos a empresas en Perú y Latinoamérica a optimizar su consumo energético, logrando ahorros reales y operaciones más sostenibles."
    }
  };
  var SHARED_SECTIONS = /^(servicios\/|cotiza(\.html)?$|recursos\/|historias\/|nosotros|como-funciona(\.html)?$|terminos(\.html)?$|privacidad(\.html)?$|blog\/|author\/)/;

  function getRelativePath(url) {
    var rootPathname = siteRootUrl.pathname;
    var pathname = decodeURI(url.pathname);
    return pathname.indexOf(decodeURI(rootPathname)) === 0
      ? pathname.slice(decodeURI(rootPathname).length)
      : pathname.replace(/^\//, "");
  }

  function readStoredCountry() {
    try {
      var stored = window.localStorage.getItem(COUNTRY_STORAGE_KEY);
      return COUNTRIES[stored] ? stored : null;
    } catch (error) {
      return null;
    }
  }

  function storeCountry(code) {
    try {
      window.localStorage.setItem(COUNTRY_STORAGE_KEY, code);
    } catch (error) {
      // Sin almacenamiento disponible: el país se deduce solo de la URL.
    }
  }

  var currentRelPath = getRelativePath(currentUrl);
  var isPeruPath = /^pe(\/|$)/.test(currentRelPath);
  var isSharedPage = !isPeruPath && SHARED_SECTIONS.test(currentRelPath);
  var requestedCountry = (currentUrl.searchParams.get("pais") || "").toLowerCase();
  var countryCode = isPeruPath ? "pe"
    : !isSharedPage ? "cl"
    : COUNTRIES[requestedCountry] ? requestedCountry
    : (readStoredCountry() || "cl");
  var country = COUNTRIES[countryCode];

  if (!isSharedPage || COUNTRIES[requestedCountry]) {
    storeCountry(countryCode);
  }

  window.clickieSite = {
    country: country.code,
    countryLabel: country.label
  };

  function getAttributionData() {
    var query = currentUrl.searchParams;
    var campaignKeys = [
      "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
      "gclid", "gbraid", "wbraid", "msclkid", "fbclid", "li_fat_id"
    ];
    var saved = {};

    try {
      saved = JSON.parse(window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY) || "{}") || {};
    } catch (error) {
      saved = {};
    }

    var currentCampaign = {};
    campaignKeys.forEach(function (key) {
      var value = query.get(key);
      if (value) {
        currentCampaign[key] = value;
      }
    });

    var attribution = Object.assign({}, saved);

    // Una nueva campaña inicia una atribución nueva dentro de la misma sesión.
    if (Object.keys(currentCampaign).length) {
      campaignKeys.forEach(function (key) {
        delete attribution[key];
      });
      Object.assign(attribution, currentCampaign);
    }

    if (!attribution.landing_page) {
      attribution.landing_page = window.location.pathname + window.location.search;
      attribution.landing_referrer = document.referrer || "";
    }

    try {
      window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(attribution));
    } catch (error) {
      // La medición no debe depender de que sessionStorage esté disponible.
    }

    return attribution;
  }

  function ensureSharedAssets() {
    var head = document.head;

    // Solo se agrega si la página no trae ya la hoja de Font Awesome (evita cargarla dos veces).
    if (head && !document.querySelector('link[data-shared-fontawesome="true"], link[href*="font-awesome"]')) {
      var fa = document.createElement("link");
      fa.rel = "stylesheet";
      fa.href = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css";
      fa.setAttribute("data-shared-fontawesome", "true");
      head.appendChild(fa);
    }
  }

  function ensureThirdPartyIntegrations() {
    var head = document.head;

    if (!head) {
      return;
    }

    if (!document.querySelector('script[src*="googletagmanager.com/gtag/js?id=' + GA_MEASUREMENT_ID + '"]')) {
      var gaLoader = document.createElement("script");
      gaLoader.async = true;
      gaLoader.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_MEASUREMENT_ID;
      gaLoader.setAttribute("data-shared-ga-loader", "true");
      head.appendChild(gaLoader);
    }

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () {
      window.dataLayer.push(arguments);
    };

    if (!window.__clickieGaInitialized) {
      window.gtag("js", new Date());
      window.gtag("config", GA_MEASUREMENT_ID);
      window.__clickieGaInitialized = true;
    }

    ensureAnalyticsHelpers();
    ensureLushaPixel(head);
  }

  // Pixel de Lusha (Website Visitors): identifica a nivel de empresa las organizaciones que visitan el sitio.
  function ensureLushaPixel(head) {
    if (document.querySelector('script[src*="lusha.com/website-visitor-pixel/"]')) {
      return;
    }

    var lusha = document.createElement("script");
    lusha.src = "https://static-packages-prod.lusha.com/website-visitor-pixel/latest/insights.min.js?nocache=" + Math.random().toString(36).substring(7);
    lusha.async = true;
    lusha.defer = true;
    lusha.onload = function () {
      window.trackingLusha.onLoad({ siteId: LUSHA_SITE_ID });
    };
    head.appendChild(lusha);
  }

  // Las páginas se publican sin ".html" (GitHub Pages sirve /cotiza desde
  // cotiza.html), así que /cotiza, /cotiza.html y /index.html se comparan
  // como la misma página.
  function normalizePath(pathname) {
    return pathname
      .replace(/\.html$/, "")
      .replace(/\/index$/, "/")
      .replace(/\/+$/, "") || "/";
  }

  // "servicios/revision-facturas-electricas.html#faq" -> "servicios/revision-facturas-electricas#faq"; "index.html" -> "".
  function cleanPath(path) {
    return String(path)
      .replace(/(^|\/)index\.html(?=$|[?#])/, "$1")
      .replace(/\.html(?=$|[?#])/, "");
  }

  function cleanAnalyticsParams(params) {
    var cleaned = {};

    Object.keys(params || {}).forEach(function (key) {
      var value = params[key];

      if (value === undefined || value === null || value === "") {
        return;
      }

      cleaned[key] = value;
    });

    return cleaned;
  }

  function normalizeText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function slugifyValue(value) {
    var normalized = normalizeText(value).toLowerCase();

    if (normalized.normalize) {
      normalized = normalized.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }

    normalized = normalized.replace(/[^a-z0-9]+/g, "_");
    normalized = normalized.replace(/^_+|_+$/g, "");

    return normalized || "sin_valor";
  }

  function mergeAnalyticsParams(baseParams, extraParams) {
    var merged = {};

    Object.keys(baseParams || {}).forEach(function (key) {
      merged[key] = baseParams[key];
    });

    Object.keys(extraParams || {}).forEach(function (key) {
      merged[key] = extraParams[key];
    });

    return cleanAnalyticsParams(merged);
  }

  function getPageGroup(pathname) {
    var path = normalizePath(pathname || window.location.pathname);

    if (path === "/" || path === "/pe") {
      return "home";
    }

    if (/\/servicios\//.test(path)) {
      return "soluciones";
    }

    if (/\/como-funciona$/.test(path)) {
      return "como_funciona";
    }

    if (/\/recursos\/calculadora$/.test(path)) {
      return "calculadora";
    }

    if (/\/recursos\//.test(path)) {
      return "recursos";
    }

    if (/\/cotiza$/.test(path)) {
      return "contacto";
    }

    if (/\/historias\//.test(path)) {
      return "historias";
    }

    if (path === "/nosotros" || /\/nosotros\//.test(path)) {
      return "nosotros";
    }

    if (/\/reportes\//.test(path)) {
      return "reportes";
    }

    return "sitio";
  }

  function resolveFormElement(formRef) {
    if (!formRef) {
      return null;
    }

    if (formRef.nodeType === 1) {
      return formRef;
    }

    if (typeof formRef.get === "function" && formRef.get(0)) {
      return formRef.get(0);
    }

    if (formRef.jquery && formRef[0]) {
      return formRef[0];
    }

    if (formRef[0] && formRef[0].nodeType === 1) {
      return formRef[0];
    }

    return null;
  }

  function ensureAnalyticsHelpers() {
    var sentKeys = window.__clickieAnalyticsSentKeys;

    if (!(sentKeys instanceof Set)) {
      sentKeys = new Set();
      window.__clickieAnalyticsSentKeys = sentKeys;
    }

    window.clickieAnalytics = window.clickieAnalytics || {};

    window.clickieAnalytics.measurementId = GA_MEASUREMENT_ID;
    window.clickieAttribution = window.clickieAttribution || {};
    window.clickieAttribution.getData = getAttributionData;
    window.clickieAnalytics.getPageGroup = getPageGroup;
    window.clickieAnalytics.normalizeText = normalizeText;
    window.clickieAnalytics.slugify = slugifyValue;
    window.clickieAnalytics.getPageContext = function (params) {
      return mergeAnalyticsParams({
        page_group: getPageGroup(window.location.pathname),
        page_path: window.location.pathname,
        page_title: document.title,
        site_country: country.code
      }, params);
    };

    window.clickieAnalytics.trackEvent = function (name, params) {
      if (typeof window.gtag !== "function" || !name) {
        return;
      }

      window.gtag("event", name, cleanAnalyticsParams(params));
    };

    window.clickieAnalytics.trackCtaClick = function (params) {
      window.clickieAnalytics.trackEvent("click_cta", window.clickieAnalytics.getPageContext(params));
    };

    window.clickieAnalytics.trackFormView = function (params) {
      window.clickieAnalytics.trackEvent("form_view", window.clickieAnalytics.getPageContext(params));
    };

    window.clickieAnalytics.trackFormStart = function (params) {
      window.clickieAnalytics.trackEvent("form_start", window.clickieAnalytics.getPageContext(params));
    };

    window.clickieAnalytics.trackLead = function (params) {
      window.clickieAnalytics.trackEvent("generate_lead", window.clickieAnalytics.getPageContext(params));
    };

    // Solicitudes comerciales enviadas desde la página de cotización.
    // Se mantiene separado de generate_lead para poder medir cotizaciones
    // sin incluir descargas de recursos u otros formularios.
    window.clickieAnalytics.trackQuoteRequest = function (params) {
      window.clickieAnalytics.trackEvent("quote_request", window.clickieAnalytics.getPageContext(params));
    };

    window.clickieAnalytics.trackDownload = function (params) {
      window.clickieAnalytics.trackEvent("file_download", window.clickieAnalytics.getPageContext(params));
    };

    window.clickieAnalytics.trackVideoStart = function (params) {
      window.clickieAnalytics.trackEvent("video_start", window.clickieAnalytics.getPageContext(params));
    };

    window.clickieAnalytics.trackContact = function (params) {
      window.clickieAnalytics.trackEvent("contact", window.clickieAnalytics.getPageContext(params));
    };

    window.clickieAnalytics.trackPageView = function (pagePath, options) {
      var settings = options || {};
      var resolvedPath = pagePath || window.location.pathname + window.location.search;
      var resolvedLocation = settings.page_location || new URL(resolvedPath, window.location.origin).href;

      window.clickieAnalytics.trackEvent("page_view", {
        page_path: resolvedPath,
        page_location: resolvedLocation,
        page_title: settings.page_title || document.title,
        page_section: settings.page_section,
        page_group: settings.page_group
      });
    };

    window.clickieAnalytics.trackSectionView = function (sectionName, options) {
      var settings = options || {};

      window.clickieAnalytics.trackEvent("section_view", {
        section_name: sectionName,
        page_section: sectionName,
        page_group: settings.page_group,
        page_path: window.location.pathname
      });

      if (settings.virtual_path) {
        window.clickieAnalytics.trackPageView(settings.virtual_path, {
          page_title: settings.page_title,
          page_location: settings.page_location,
          page_section: sectionName,
          page_group: settings.page_group
        });
      }
    };

    window.clickieAnalytics.trackOnce = function (key, callback) {
      if (!key || sentKeys.has(key)) {
        return false;
      }

      sentKeys.add(key);

      if (typeof callback === "function") {
        callback();
      }

      return true;
    };

    window.clickieAnalytics.bindFormStart = function (formRef, params) {
      var form = resolveFormElement(formRef);
      var settings = params || {};
      var onceKey = settings.once_key || [
        "form-start",
        window.location.pathname,
        settings.form_id || settings.form_type || "form"
      ].join(":");

      if (!form || form.__clickieFormStartBound) {
        return;
      }

      form.__clickieFormStartBound = true;

      function trackStart() {
        window.clickieAnalytics.trackOnce(onceKey, function () {
          window.clickieAnalytics.trackFormStart(settings);
        });
      }

      form.addEventListener("focusin", trackStart, true);
      form.addEventListener("input", trackStart, true);
      form.addEventListener("change", trackStart, true);
    };
  }

  function siteUrl(path) {
    return new URL(cleanPath(path), siteRootUrl).href;
  }

  // URL de una página en la versión del país actual. Si el país todavía
  // no tiene esa página propia, cae a la versión común (raíz).
  function localUrl(path) {
    if (!country.localPages) {
      // La portada se enlaza sin "index.html" para no duplicar la URL.
      return siteUrl(path.replace(/^index\.html/, country.basePath));
    }

    var match = path.match(/^([^?#]*)(.*)$/);
    var page = match[1] || "index.html";
    var suffix = match[2];

    if (country.localPages.indexOf(page) === -1) {
      return siteUrl(path);
    }

    return siteUrl(page === "index.html" ? country.basePath : country.basePath + page) + suffix;
  }

  // URL equivalente de la página actual en otro país (o su home si no existe).
  function countrySwitchUrl(targetCode) {
    var target = COUNTRIES[targetCode];
    var page = isPeruPath ? currentRelPath.replace(/^pe\/?/, "") : currentRelPath;

    // Se compara con localPages en su forma con ".html" (las URLs públicas no la llevan).
    page = page.replace(/(^|\/)$/, "$1index.html");
    if (!/\.html$/.test(page)) {
      page += ".html";
    }

    var hasLocalVersion = !target.localPages || target.localPages.indexOf(page) !== -1;

    // Página común sin versión propia del país: se queda en la misma
    // página y solo cambia el país (menú, CTA y leads).
    if (isSharedPage && !(target.localPages && hasLocalVersion)) {
      var samePage = new URL(currentUrl.href);
      samePage.searchParams.set("pais", target.code);
      return samePage.href;
    }

    if (!hasLocalVersion) {
      page = "index.html";
    }

    return siteUrl(page === "index.html" ? target.basePath : target.basePath + page);
  }

  // Logos de reconocimientos y alianzas para el pie de página.
  function footerBackingLogos() {
    return [
      ["avonni", "Premio Nacional de Innovación Avonni 2026"],
      ["corfo", "Corfo"],
      ["chilemass", "ChileMass"],
      ["anesco", "ANESCO Chile"]
    ].map(function (logo) {
      return "<img src=\"" + siteUrl("assets/logos/reconocimientos/" + logo[0] + ".png") + "\" alt=\"" + logo[1] + "\" class=\"footer-backing-logo footer-backing-logo--" + logo[0] + "\" loading=\"lazy\" decoding=\"async\" />";
    }).join("");
  }

  function showStory(slug) {
    return !country.stories || country.stories.indexOf(slug) !== -1;
  }

  function isCurrentPage(path) {
    return currentPath === normalizePath(new URL(localUrl(path)).pathname);
  }

  function dropdownItemClass(path, extraClass) {
    var classes = "mega-item";

    if (extraClass) {
      classes += " " + extraClass;
    }

    if (path && isCurrentPage(path)) {
      classes += " mega-item--active";
    }

    return classes;
  }

  var currentPath = normalizePath(currentUrl.pathname);
  var rootPath = normalizePath(new URL(country.basePath, siteRootUrl).pathname);
  var homePath = normalizePath(new URL(country.basePath + "index.html", siteRootUrl).pathname);
  var isHome = currentPath === homePath || currentPath === rootPath;
  var navbarClass = isHome ? "navbar" : "navbar scrolled";
  var logoHref = isHome ? "#hero" : localUrl("index.html");
  var serviciosHref = isHome ? "#servicios" : localUrl("index.html#servicios");
  var comoFuncionaHref = siteUrl("como-funciona.html");
  var historiasHref = isHome ? "#historias" : localUrl("index.html#historias");
  var recursosHref = isHome ? "#recursos" : localUrl("index.html#recursos");
  var contactoHref = isHome ? "#contacto" : localUrl("index.html#contacto");
  function mobileItemClass(path, extraClass) {
    var classes = "menu-item";

    if (extraClass) {
      classes += " " + extraClass;
    }

    if (path && isCurrentPage(path)) {
      classes += " active";
    }

    return classes;
  }

  // Selector de país (Chile / Perú). En el navbar de escritorio es compacto
  // (bandera actual + menú desplegable); en el menú móvil y el footer
  // muestra ambas opciones.
  function countrySwitch(variant) {
    var links = Object.keys(COUNTRIES).map(function (code) {
      var item = COUNTRIES[code];
      var isActive = code === country.code;
      return "<a href=\"" + (isActive ? localUrl("index.html") : countrySwitchUrl(code)) + "\""
        + " class=\"country-switch-option" + (isActive ? " is-active" : "") + "\""
        + " hreflang=\"" + item.hreflang + "\""
        + " data-country=\"" + item.code + "\""
        + (isActive ? " aria-current=\"true\"" : "") + ">"
        + "<span class=\"metric-flag " + item.flagClass + " country-switch-flag\" aria-hidden=\"true\"></span>"
        + "<span>" + item.label + "</span></a>";
    }).join("");

    if (variant === "navbar") {
      return "<div class=\"country-switch country-switch--navbar\">"
        + "<button type=\"button\" class=\"country-switch-trigger\" aria-haspopup=\"true\" aria-label=\"País: " + country.label + ". Cambiar país\" title=\"Clickie " + country.label + "\">"
        + "<span class=\"metric-flag " + country.flagClass + " country-switch-flag\" aria-hidden=\"true\"></span>"
        + "<svg class=\"dropdown-chevron\" width=\"10\" height=\"6\" viewBox=\"0 0 10 6\" fill=\"none\" aria-hidden=\"true\"><path d=\"M1 1L5 5L9 1\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>"
        + "</button>"
        + "<div class=\"country-switch-menu\" role=\"group\" aria-label=\"Elegir país\">" + links + "</div>"
        + "</div>";
    }

    return "<div class=\"country-switch country-switch--" + variant + "\" role=\"group\" aria-label=\"Elegir país\">" + links + "</div>";
  }

  var mobileCaseLink = isHome
    ? "<a href=\"#recursos\" class=\"" + mobileItemClass(null, "hidden") + "\" onclick=\"setTimeout(()=>openLeadModal('caso-oxxo','Caso de Éxito OXXO'),300)\"><i class=\"fa-solid fa-chart-line mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>Caso de Éxito OXXO</span></a>"
    : "<a href=\"" + siteUrl("recursos/casos-de-exito.html") + "\" class=\"" + mobileItemClass("recursos/casos-de-exito.html", "hidden") + "\"><i class=\"fa-solid fa-chart-line mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>Caso de Éxito OXXO</span></a>";

  var mobileMenu = ""
    + "<div class=\"mobile-menu menu-mobile\" id=\"mobileMenu\" role=\"dialog\" aria-modal=\"true\">"
    + "  <button class=\"mobile-menu-close menu-close\" id=\"mobileClose\" aria-label=\"Cerrar menú\"><i class=\"fa-solid fa-xmark\" aria-hidden=\"true\"></i></button>"
    + "  <button class=\"mobile-servicios-toggle menu-section-title\"><span>Servicios</span><i class=\"fa-solid fa-chevron-down dropdown-chevron menu-chevron\" aria-hidden=\"true\"></i></button>"
    + "  <div class=\"mobile-servicios-sub menu-section\">"
    + "    <span class=\"mobile-subheading menu-subheading\">Por Rubro</span>"
    + "    <a href=\"" + localUrl("servicios/gestion-energetica-retail.html") + "\" class=\"" + mobileItemClass("servicios/gestion-energetica-retail.html", "mobile-item--featured-retail") + "\"><i class=\"fa-solid fa-store mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>Retail</span></a>"
    + "    <a href=\"" + localUrl("servicios/eficiencia-energetica.html") + "\" class=\"" + mobileItemClass("servicios/eficiencia-energetica.html") + "\"><i class=\"fa-solid fa-industry mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>Industria</span></a>"
    + "    <div class=\"mobile-sub-divider menu-divider\"></div>"
    + "    <span class=\"mobile-subheading menu-subheading\">Por Solución</span>"
    + "    <a href=\"" + localUrl("servicios/revision-facturas-electricas.html") + "\" class=\"" + mobileItemClass("servicios/revision-facturas-electricas.html") + "\"><i class=\"fa-solid fa-file-lines mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>UBM — Gestión de Suministros</span></a>"
    + "    <a href=\"" + localUrl("servicios/ems.html") + "\" class=\"" + mobileItemClass("servicios/ems.html") + "\"><i class=\"fa-solid fa-chart-column mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>EMS — Monitoreo y Optimización</span></a>"
    + "    <a href=\"" + localUrl("servicios/bms.html") + "\" class=\"" + mobileItemClass("servicios/bms.html") + "\"><i class=\"fa-solid fa-desktop mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>BMS — Control Inteligente</span></a>"
    + "    <a href=\"" + localUrl("servicios/remarcacion.html") + "\" class=\"" + mobileItemClass("servicios/remarcacion.html") + "\"><i class=\"fa-solid fa-bolt mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>Remarcación y Submetering</span></a>"
    + "  </div>"
    + "  <a href=\"" + comoFuncionaHref + "\" class=\"" + mobileItemClass("como-funciona.html") + "\"><i class=\"fa-solid fa-arrow-right-arrow-left mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>Cómo funciona</span></a>"
    + "  <button class=\"mobile-historias-toggle menu-section-title\"><span>Historias de éxito</span><i class=\"fa-solid fa-chevron-down dropdown-chevron menu-chevron\" aria-hidden=\"true\"></i></button>"
    + "  <div class=\"mobile-historias-sub menu-section\">"
    + (showStory("oxxo") ? "    <a href=\"" + siteUrl("historias/oxxo.html") + "\" class=\"" + mobileItemClass("historias/oxxo.html") + "\"><i class=\"fa-solid fa-store mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>OXXO</span></a>" : "")
    + (showStory("starbucks") ? "    <a href=\"" + siteUrl("historias/starbucks.html") + "\" class=\"" + mobileItemClass("historias/starbucks.html") + "\"><i class=\"fa-solid fa-mug-hot mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>Starbucks</span></a>" : "")
    + (showStory("copec") ? "    <a href=\"" + siteUrl("historias/copec.html") + "\" class=\"" + mobileItemClass("historias/copec.html") + "\"><i class=\"fa-solid fa-gas-pump mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>COPEC</span></a>" : "")
    + (showStory("lipigas") ? "    <a href=\"" + siteUrl("historias/lipigas.html") + "\" class=\"" + mobileItemClass("historias/lipigas.html") + "\"><i class=\"fa-solid fa-fire-flame-simple mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>LIPIGAS</span></a>" : "")
    + (showStory("tattersall") ? "    <a href=\"" + siteUrl("historias/tattersall.html") + "\" class=\"" + mobileItemClass("historias/tattersall.html") + "\"><i class=\"fa-solid fa-building mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>Tattersall</span></a>" : "")
    + (showStory("renova") ? "    <a href=\"" + siteUrl("historias/renova.html") + "\" class=\"" + mobileItemClass("historias/renova.html", "hidden") + "\"><i class=\"fa-solid fa-leaf mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>RENOVA</span></a>" : "")
    + (showStory("preunic") ? "    <a href=\"" + siteUrl("historias/preunic.html") + "\" class=\"" + mobileItemClass("historias/preunic.html") + "\"><i class=\"fa-solid fa-bag-shopping mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>Preunic</span></a>" : "")
    + "  </div>"
    + "  <button class=\"mobile-recursos-toggle menu-section-title\"><span>Recursos</span><i class=\"fa-solid fa-chevron-down dropdown-chevron menu-chevron\" aria-hidden=\"true\"></i></button>"
    + "  <div class=\"mobile-recursos-sub menu-section\">"
    + "    <a href=\"" + siteUrl("recursos/analisis-ems-2025/") + "\" class=\"" + mobileItemClass("recursos/analisis-ems-2025/", "mobile-item--featured") + "\"><i class=\"fa-solid fa-chart-line mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>Análisis EMS 2025 <em>Nuevo</em></span></a>"
    + "    <a href=\"" + siteUrl("recursos/guias.html") + "\" class=\"" + mobileItemClass("recursos/guias.html") + "\"><i class=\"fa-solid fa-book-open mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>Guías de Ahorro Energético</span></a>"
    + "    <a href=\"" + siteUrl("recursos/casos-de-negocio.html") + "\" class=\"" + mobileItemClass("recursos/casos-de-negocio.html") + "\"><i class=\"fa-solid fa-file-invoice-dollar mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>Casos de Negocio por Rubro <em>Nuevo</em></span></a>"
    + "    <a href=\"" + siteUrl("recursos/blog.html") + "\" class=\"" + mobileItemClass("recursos/blog.html") + "\"><i class=\"fa-solid fa-pen-nib mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>Blog</span></a>"
    +      mobileCaseLink
    + "    <a href=\"" + siteUrl("recursos/encuesta-madurez.html") + "\" class=\"" + mobileItemClass("recursos/encuesta-madurez.html") + "\"><i class=\"fa-solid fa-list-check mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>Encuesta de Madurez Energética</span></a>"
    + "    <a href=\"https://www.youtube.com/@clickie4338\" target=\"_blank\" rel=\"noopener\" class=\"" + mobileItemClass(null) + "\"><i class=\"fa-solid fa-circle-play mobile-sub-icon menu-item-icon\" aria-hidden=\"true\"></i><span>Canal de YouTube</span></a>"
    + "  </div>"
    + "  <button class=\"mobile-nosotros-toggle menu-section-title\"><span>Nosotros</span><i class=\"fa-solid fa-chevron-down dropdown-chevron menu-chevron\" aria-hidden=\"true\"></i></button>"
    + "  <div class=\"mobile-nosotros-sub menu-section\">"
    + "    <a href=\"" + siteUrl("nosotros.html") + "\" class=\"" + mobileItemClass("nosotros.html") + "\"><span>Nuestros Valores</span></a>"
    + "    <a href=\"" + siteUrl("recursos/blog.html?categoria=prensa") + "\" class=\"" + mobileItemClass("recursos/blog.html") + "\"><span>Prensa</span></a>"
    + "    <a href=\"" + contactoHref + "\" class=\"" + mobileItemClass(null) + "\"><span>Contacto</span></a>"
    + "  </div>"
    +      countrySwitch("mobile")
    + "  <a href=\"https://app.clickie.io/\" class=\"nav-link menu-link-secondary\" target=\"_blank\" rel=\"noopener\">Iniciar sesión</a>"
    + "  <div class=\"menu-cta\">"
    + "    <a href=\"" + localUrl("cotiza.html") + "\" class=\"btn btn-primary\">Cotiza aquí</a>"
    + "  </div>"
    + "</div>";

  var navbar = ""
    + "<nav class=\"" + navbarClass + "\" id=\"navbar\" role=\"navigation\" aria-label=\"Navegación principal\">"
    + "  <div class=\"container\">"
    + "    <div class=\"navbar-inner\">"
    + "      <a href=\"" + logoHref + "\" class=\"navbar-logo\" aria-label=\"Clickie inicio\"><img src=\"" + siteUrl("assets/logo-clickie-menu.png") + "\" alt=\"Clickie\" class=\"navbar-logo-full\" />"
    + "      </a>"
    + "      <div class=\"navbar-nav\">"
    + "        <div class=\"nav-dropdown\" id=\"navDropdownServicios\">"
    + "          <a href=\"" + serviciosHref + "\" class=\"nav-link nav-link-dropdown\">Servicios <svg class=\"dropdown-chevron\" width=\"10\" height=\"6\" viewBox=\"0 0 10 6\" fill=\"none\"><path d=\"M1 1L5 5L9 1\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></a>"
    + "          <div class=\"mega-dropdown mega-dropdown--services-full\" id=\"megaDropdownServicios\">"
    + "            <div class=\"mega-dropdown-inner mega-dropdown-layout mega-dropdown-layout--services-full\">"
    + "              <div class=\"mega-dropdown-section\">"
    + "                <span class=\"mega-dropdown-section-title\">POR RUBRO</span>"
    + "                <p class=\"mega-dropdown-section-copy\">Soluciones por industria.</p>"
    + "                <div class=\"mega-dropdown-items\">"
    + "                  <a href=\"" + localUrl("servicios/gestion-energetica-retail.html") + "\" class=\"" + dropdownItemClass("servicios/gestion-energetica-retail.html", "mega-item--featured-retail") + "\">"
    + "                    <div class=\"mega-item-icon\"><i class=\"fa-solid fa-store\" aria-hidden=\"true\"></i></div>"
    + "                    <div class=\"mega-item-content\"><strong>Retail</strong><span>Eficiencia energética en tiendas y cadenas comerciales.</span></div>"
    + "                  </a>"
    + "                  <a href=\"" + localUrl("servicios/eficiencia-energetica.html") + "\" class=\"" + dropdownItemClass("servicios/eficiencia-energetica.html") + "\">"
    + "                    <div class=\"mega-item-icon\"><i class=\"fa-solid fa-industry\" aria-hidden=\"true\"></i></div>"
    + "                    <div class=\"mega-item-content\"><strong>Industria</strong><span>Optimización energética en plantas e instalaciones industriales.</span></div>"
    + "                  </a>"
    + "                </div>"
    + "              </div>"
    + "              <div class=\"mega-dropdown-section\">"
    + "                <span class=\"mega-dropdown-section-title\">POR SOLUCIÓN</span>"
    + "                <p class=\"mega-dropdown-section-copy\">Nuestras plataformas de gestión energética.</p>"
    + "                <div class=\"mega-dropdown-items mega-dropdown-items--2col\">"
    + "                  <a href=\"" + localUrl("servicios/revision-facturas-electricas.html") + "\" class=\"" + dropdownItemClass("servicios/revision-facturas-electricas.html") + "\">"
    + "                    <div class=\"mega-item-icon\"><i class=\"fa-solid fa-file-invoice\" aria-hidden=\"true\"></i></div>"
    + "                    <div class=\"mega-item-content\"><strong>UBM</strong><span>Gestión de Suministros Eléctricos.</span></div>"
    + "                  </a>"
    + "                  <a href=\"" + localUrl("servicios/ems.html") + "\" class=\"" + dropdownItemClass("servicios/ems.html") + "\">"
    + "                    <div class=\"mega-item-icon\"><i class=\"fa-solid fa-chart-column\" aria-hidden=\"true\"></i></div>"
    + "                    <div class=\"mega-item-content\"><strong>EMS</strong><span>Monitoreo, Gestión y Optimización Energética en Tiempo Real.</span></div>"
    + "                  </a>"
    + "                  <a href=\"" + localUrl("servicios/bms.html") + "\" class=\"" + dropdownItemClass("servicios/bms.html") + "\">"
    + "                    <div class=\"mega-item-icon\"><i class=\"fa-solid fa-sliders\" aria-hidden=\"true\"></i></div>"
    + "                    <div class=\"mega-item-content\"><strong>BMS</strong><span>Control Inteligente.</span></div>"
    + "                  </a>"
    + "                  <a href=\"" + localUrl("servicios/remarcacion.html") + "\" class=\"" + dropdownItemClass("servicios/remarcacion.html") + "\">"
    + "                    <div class=\"mega-item-icon\"><i class=\"fa-solid fa-bolt\" aria-hidden=\"true\"></i></div>"
    + "                    <div class=\"mega-item-content\"><strong>Remarcación y Submetering</strong><span>Distribución interna justa de energía.</span></div>"
    + "                  </a>"
    + "                </div>"
    + "              </div>"
    + "            </div>"
    + "          </div>"
    + "        </div>"
    + "        <a href=\"" + comoFuncionaHref + "\" class=\"nav-link" + (isCurrentPage("como-funciona.html") ? " active" : "") + "\">Cómo funciona</a>"
    + "        <div class=\"nav-dropdown\" id=\"navDropdownHistorias\">"
    + "          <a href=\"" + historiasHref + "\" class=\"nav-link nav-link-dropdown\">Historias de éxito <svg class=\"dropdown-chevron\" width=\"10\" height=\"6\" viewBox=\"0 0 10 6\" fill=\"none\"><path d=\"M1 1L5 5L9 1\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></a>"
    + "          <div class=\"mega-dropdown mega-dropdown--compact mega-dropdown--historias\" id=\"megaDropdownHistorias\">"
    + "            <div class=\"mega-dropdown-inner mega-dropdown-layout mega-dropdown-layout--compact-1col\">"
    + "              <div class=\"mega-dropdown-section\">"
    + "                <span class=\"mega-dropdown-section-title\">CASOS DESTACADOS</span>"
    + "                <div class=\"mega-dropdown-items mega-dropdown-items--stories-simple\">"
    + (showStory("oxxo") ? "                  <a href=\"" + siteUrl("historias/oxxo.html") + "\" class=\"" + dropdownItemClass("historias/oxxo.html", "mega-item--story-logo") + "\" aria-label=\"OXXO\"><div class=\"mega-item-logo-wrap\"><img src=\"" + siteUrl("assets/logos/clickie-oxxo.png") + "\" alt=\"OXXO\" class=\"mega-item-logo mega-item-logo--oxxo\" /></div><div class=\"mega-item-content\"><strong>OXXO</strong><span>Ahorro energético en más de 230 tiendas.</span></div></a>" : "")
    + (showStory("starbucks") ? "                  <a href=\"" + siteUrl("historias/starbucks.html") + "\" class=\"" + dropdownItemClass("historias/starbucks.html", "mega-item--story-logo") + "\" aria-label=\"Starbucks\"><div class=\"mega-item-logo-wrap\"><img src=\"" + siteUrl("assets/logos/clickie-starbucks.png") + "\" alt=\"Starbucks\" class=\"mega-item-logo mega-item-logo--starbucks\" /></div><div class=\"mega-item-content\"><strong>Starbucks</strong><span>Monitoreo en tiempo real de sus locales.</span></div></a>" : "")
    + (showStory("copec") ? "                  <a href=\"" + siteUrl("historias/copec.html") + "\" class=\"" + dropdownItemClass("historias/copec.html", "mega-item--story-logo") + "\" aria-label=\"COPEC\"><div class=\"mega-item-logo-wrap\"><img src=\"" + siteUrl("assets/logos/clickie-copec.svg") + "\" alt=\"COPEC\" class=\"mega-item-logo mega-item-logo--copec\" /></div><div class=\"mega-item-content\"><strong>COPEC</strong><span>Monitoreo centralizado de energías renovables.</span></div></a>" : "")
    + (showStory("lipigas") ? "                  <a href=\"" + siteUrl("historias/lipigas.html") + "\" class=\"" + dropdownItemClass("historias/lipigas.html", "mega-item--story-logo") + "\" aria-label=\"Lipigas\"><div class=\"mega-item-logo-wrap\"><img src=\"" + siteUrl("assets/logos/clickie-lipigas.png") + "\" alt=\"Lipigas\" class=\"mega-item-logo mega-item-logo--lipigas\" /></div><div class=\"mega-item-content\"><strong>Lipigas</strong><span>Eficiencia energética en sus plantas productivas.</span></div></a>" : "")
    + (showStory("tattersall") ? "                  <a href=\"" + siteUrl("historias/tattersall.html") + "\" class=\"" + dropdownItemClass("historias/tattersall.html", "mega-item--story-logo") + "\" aria-label=\"Tattersall\"><div class=\"mega-item-logo-wrap\"><img src=\"" + siteUrl("assets/logos/clickie-tattersall.png") + "\" alt=\"Tattersall\" class=\"mega-item-logo mega-item-logo--tattersall\" /></div><div class=\"mega-item-content\"><strong>Tattersall</strong><span>Gestión energética de 45 puntos críticos.</span></div></a>" : "")
    + (showStory("preunic") ? "                  <a href=\"" + siteUrl("historias/preunic.html") + "\" class=\"" + dropdownItemClass("historias/preunic.html", "mega-item--story-logo") + "\" aria-label=\"Preunic\"><div class=\"mega-item-logo-wrap\"><img src=\"" + siteUrl("assets/logos/clickie-preunic.png") + "\" alt=\"Preunic\" class=\"mega-item-logo mega-item-logo--preunic\" /></div><div class=\"mega-item-content\"><strong>Preunic</strong><span>Control automatizado de energía en tiendas.</span></div></a>" : "")
    + "                </div>"
    + "              </div>"
    + "            </div>"
    + "          </div>"
    + "        </div>"
    + "        <div class=\"nav-dropdown\" id=\"navDropdownRecursos\">"
    + "          <a href=\"" + recursosHref + "\" class=\"nav-link nav-link-dropdown\">Recursos <svg class=\"dropdown-chevron\" width=\"10\" height=\"6\" viewBox=\"0 0 10 6\" fill=\"none\"><path d=\"M1 1L5 5L9 1\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></a>"
    + "          <div class=\"mega-dropdown mega-dropdown--compact mega-dropdown--recursos\" id=\"megaDropdownRecursos\">"
    + "            <div class=\"mega-dropdown-inner mega-dropdown-layout mega-dropdown-layout--compact-3col\">"
    + "              <div class=\"mega-dropdown-section\">"
    + "                <span class=\"mega-dropdown-section-title\">APRENDER</span>"
    + "                <div class=\"mega-dropdown-items\">"
    + "                  <a href=\"" + siteUrl("recursos/guias.html") + "\" class=\"" + dropdownItemClass("recursos/guias.html") + "\"><div class=\"mega-item-icon\"><i class=\"fa-solid fa-book-open\" aria-hidden=\"true\"></i></div><div class=\"mega-item-content\"><strong>Guías</strong><span>Consejos para ahorrar energía por rubro.</span></div></a>"
    + "                  <a href=\"" + siteUrl("recursos/blog.html") + "\" class=\"" + dropdownItemClass("recursos/blog.html") + "\"><div class=\"mega-item-icon\"><i class=\"fa-solid fa-pen-nib\" aria-hidden=\"true\"></i></div><div class=\"mega-item-content\"><strong>Blog</strong><span>Ideas y novedades sobre gestión energética.</span></div></a>"
    + "                  <a href=\"https://www.youtube.com/@clickie4338\" target=\"_blank\" rel=\"noopener\" class=\"" + dropdownItemClass(null) + "\"><div class=\"mega-item-icon\"><i class=\"fa-solid fa-circle-play\" aria-hidden=\"true\"></i></div><div class=\"mega-item-content\"><strong>YouTube</strong><span>Videos sobre energía y Clickie.</span></div></a>"
    + "                </div>"
    + "              </div>"
    + "              <div class=\"mega-dropdown-section\">"
    + "                <span class=\"mega-dropdown-section-title\">EVALUAR</span>"
    + "                <div class=\"mega-dropdown-items\">"
    + "                  <a href=\"" + siteUrl("recursos/casos-de-negocio.html") + "\" class=\"" + dropdownItemClass("recursos/casos-de-negocio.html") + "\"><div class=\"mega-item-icon\"><i class=\"fa-solid fa-file-invoice-dollar\" aria-hidden=\"true\"></i></div><div class=\"mega-item-content\"><strong>Casos de Negocio</strong><span>Ahorro y retorno de inversión por rubro.</span></div></a>"
    + "                  <a href=\"" + siteUrl("recursos/casos-de-exito.html") + "\" class=\"" + dropdownItemClass("recursos/casos-de-exito.html", "hidden") + "\"><div class=\"mega-item-icon\"><i class=\"fa-solid fa-chart-line\" aria-hidden=\"true\"></i></div><div class=\"mega-item-content\"><strong>Casos de éxito</strong></div></a>"
    + "                  <a href=\"" + siteUrl("recursos/encuesta-madurez.html") + "\" class=\"" + dropdownItemClass("recursos/encuesta-madurez.html") + "\"><div class=\"mega-item-icon\"><i class=\"fa-solid fa-list-check\" aria-hidden=\"true\"></i></div><div class=\"mega-item-content\"><strong>Encuesta</strong><span>Evalúa la madurez energética de tu empresa.</span></div></a>"
    + "                </div>"
    + "              </div>"
    + "              <div class=\"mega-dropdown-section mega-dropdown-section--featured\">"
    + "                <span class=\"mega-dropdown-section-title\">Destacado <span class=\"mega-section-badge\">Nuevo</span></span>"
    + "                <a href=\"" + siteUrl("recursos/analisis-ems-2025/") + "\" class=\"mega-featured-card " + (isCurrentPage("recursos/analisis-ems-2025/") ? "is-current" : "") + "\">"
    + "                  <div class=\"mega-featured-card-icon\"><i class=\"fa-solid fa-chart-line\" aria-hidden=\"true\"></i></div>"
    + "                  <strong class=\"mega-featured-card-title\">EMS 2025: De Dashboards a Autonomía</strong>"
    + "                  <span class=\"mega-featured-card-desc\">Lectura Clickie del informe Verdantix · 47 proveedores · LATAM</span>"
    + "                  <span class=\"mega-featured-card-cta\">Leer análisis →</span>"
    + "                </a>"
    + "              </div>"
    + "            </div>"
    + "          </div>"
    + "        </div>"
    + "        <div class=\"nav-dropdown\" id=\"navDropdownNosotros\">"
    + "          <a href=\"" + siteUrl("nosotros.html") + "\" class=\"nav-link nav-link-dropdown\">Nosotros <svg class=\"dropdown-chevron\" width=\"10\" height=\"6\" viewBox=\"0 0 10 6\" fill=\"none\"><path d=\"M1 1L5 5L9 1\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></a>"
    + "          <div class=\"mega-dropdown mega-dropdown--compact mega-dropdown--nosotros\" id=\"megaDropdownNosotros\">"
    + "            <div class=\"mega-dropdown-inner mega-dropdown-layout mega-dropdown-layout--compact-1col\">"
    + "              <div class=\"mega-dropdown-section\">"
    + "                <div class=\"mega-dropdown-items\">"
    + "                  <a href=\"" + siteUrl("nosotros.html") + "\" class=\"" + dropdownItemClass("nosotros.html") + "\"><div class=\"mega-item-content\"><strong>Nuestros valores</strong></div></a>"
    + "                  <a href=\"" + siteUrl("recursos/blog.html?categoria=prensa") + "\" class=\"" + dropdownItemClass("recursos/blog.html") + "\"><div class=\"mega-item-content\"><strong>Prensa</strong></div></a>"
    + "                  <a href=\"" + contactoHref + "\" class=\"" + dropdownItemClass(null) + "\"><div class=\"mega-item-content\"><strong>Contacto</strong></div></a>"
    + "                </div>"
    + "              </div>"
    + "              <a class=\"mega-about-feature\" href=\"" + siteUrl("nosotros.html") + "\">"
    + "                <img src=\"" + siteUrl("assets/equipo-clickie-2026.jpg") + "\" width=\"1500\" height=\"1000\" alt=\"El equipo Clickie reunido al aire libre\" loading=\"lazy\" />"
    + "                <div class=\"mega-about-copy\"><p>Simplificamos la relación de las personas con la energía.</p><span>Conoce al equipo <span aria-hidden=\"true\">→</span></span></div>"
    + "              </a>"
    + "            </div>"
    + "          </div>"
    + "        </div>"
    + "      </div>"
    + "      <div class=\"navbar-actions\">"
    +          countrySwitch("navbar")
    + "        <a href=\"https://app.clickie.io/\" class=\"btn btn-outline btn-sm\" target=\"_blank\" rel=\"noopener\">Iniciar sesión</a>"
    + "        <a href=\"" + localUrl("cotiza.html") + "\" class=\"btn btn-primary btn-sm\">Cotiza aquí</a>"
    + "      </div>"
    + "      <button class=\"hamburger\" id=\"hamburger\" aria-label=\"Abrir menú móvil\">"
    + "        <span></span><span></span><span></span>"
    + "      </button>"
    + "    </div>"
    + "  </div>"
    + "</nav>";

  var footer = ""
    + "<footer class=\"footer\" role=\"contentinfo\">"
    + "  <div class=\"container\">"
    + "    <div class=\"footer-main\">"
    + "      <div class=\"footer-brand\">"
    + "        <a href=\"" + logoHref + "\" class=\"navbar-logo navbar-logo--light\"><img src=\"" + siteUrl("assets/logo-clickie-web.png") + "\" alt=\"Clickie\" class=\"navbar-logo-full\" />"
    + "        </a>"
    + "        <p>" + country.footerCopy + "</p>"
    + "        <div class=\"social-links\">"
    + "          <a href=\"https://www.linkedin.com/company/onclickie\" class=\"social-link\" target=\"_blank\" rel=\"noopener\" aria-label=\"LinkedIn\"><i class=\"fa-solid fa-briefcase\" aria-hidden=\"true\"></i></a>"
    + "          <a href=\"https://www.youtube.com/@clickie4338\" class=\"social-link\" target=\"_blank\" rel=\"noopener\" aria-label=\"YouTube\"><i class=\"fa-solid fa-play\" aria-hidden=\"true\"></i></a>"
    + "          <a href=\"" + siteUrl("recursos/blog.html") + "\" class=\"social-link\" aria-label=\"Blog\"><i class=\"fa-solid fa-pen-nib\" aria-hidden=\"true\"></i></a>"
    + "        </div>"
    + "      </div>"
    + "      <div class=\"footer-col\">"
    + "        <h4>Servicios</h4>"
    + "        <div class=\"footer-links\">"
    + "          <a href=\"" + localUrl("servicios/gestion-energetica-retail.html") + "\" class=\"footer-link\">Retail</a>"
    + "          <a href=\"" + localUrl("servicios/eficiencia-energetica.html") + "\" class=\"footer-link\">Industria</a>"
    + "          <a href=\"" + localUrl("servicios/revision-facturas-electricas.html") + "\" class=\"footer-link\">UBM</a>"
    + "          <a href=\"" + localUrl("servicios/ems.html") + "\" class=\"footer-link\">EMS</a>"
    + "          <a href=\"" + localUrl("servicios/bms.html") + "\" class=\"footer-link\">BMS</a>"
    + "          <a href=\"" + localUrl("servicios/remarcacion.html") + "\" class=\"footer-link\">Remarcación y Submetering</a>"
    + "        </div>"
    + "      </div>"
    + "      <div class=\"footer-col\">"
    + "        <h4>Historias de éxito</h4>"
    + "        <div class=\"footer-links\">"
    + (showStory("oxxo") ? "          <a href=\"" + siteUrl("historias/oxxo.html") + "\" class=\"footer-link\">OXXO — Tiendas inteligentes</a>" : "")
    + (showStory("copec") ? "          <a href=\"" + siteUrl("historias/copec.html") + "\" class=\"footer-link\">COPEC — Estaciones de servicio</a>" : "")
    + (showStory("lipigas") ? "          <a href=\"" + siteUrl("historias/lipigas.html") + "\" class=\"footer-link\">LIPIGAS — Industria gasífera</a>" : "")
    + (showStory("la-araucana") ? "          <a href=\"" + siteUrl("historias/la-araucana.html") + "\" class=\"footer-link\">La Araucana — Gestión sostenible</a>" : "")
    + (showStory("preunic") ? "          <a href=\"" + siteUrl("historias/preunic.html") + "\" class=\"footer-link\">Preunic — Retail multisucursal</a>" : "")
    + (showStory("tattersall") ? "          <a href=\"" + siteUrl("historias/tattersall.html") + "\" class=\"footer-link\">Tattersall — Eficiencia operativa</a>" : "")
    + (showStory("starbucks") ? "          <a href=\"" + siteUrl("historias/starbucks.html") + "\" class=\"footer-link\">Starbucks — Consumo en tiendas</a>" : "")
    + "        </div>"
    + "      </div>"
    + "      <div class=\"footer-col\">"
    + "        <h4>Acceso rápido</h4>"
    + "        <div class=\"footer-links\">"
    + "          <a href=\"https://app.clickie.io/\" class=\"footer-link\" target=\"_blank\">Ingresar a la plataforma</a>"
    + "          <a href=\"" + siteUrl("recursos/blog.html") + "\" class=\"footer-link\">Blog</a>"
    + "          <a href=\"" + comoFuncionaHref + "\" class=\"footer-link\">Cómo funciona</a>"
    + "          <a href=\"mailto:hola@clickie.io\" class=\"footer-link\">hola@clickie.io</a>"
    + "        </div>"
    + "      </div>"
    + "    </div>"
    + "    <div class=\"footer-backing\">"
    + "      <span class=\"footer-backing-label\">Nos respaldan</span>"
    + "      <div class=\"footer-backing-logos\">"
    +          footerBackingLogos()
    + "      </div>"
    + "    </div>"
    + "    <div class=\"footer-bottom\">"
    + "      <span class=\"footer-copy\">© 2017–2026 Desarrollos y Proyectos Clickie SpA. Todos los derechos reservados.</span>"
    +        countrySwitch("footer")
    + "      <div class=\"footer-legal\">"
    + "        <a href=\"" + siteUrl("terminos.html") + "\" target=\"_blank\" rel=\"noopener\">Términos y condiciones</a>"
    + "        <a href=\"" + siteUrl("privacidad.html") + "\" target=\"_blank\" rel=\"noopener\">Política de privacidad</a>"
    + "      </div>"
    + "    </div>"
    + "  </div>"
    + "</footer>";

  function mountLayout(name, markup) {
    var placeholders = document.querySelectorAll("[data-site-shell=\"" + name + "\"]");

    placeholders.forEach(function (placeholder) {
      placeholder.outerHTML = markup;
    });
  }

  ensureSharedAssets();
  getAttributionData();
  ensureThirdPartyIntegrations();
  mountLayout("mobile-menu", mobileMenu);
  mountLayout("navbar", navbar);
  mountLayout("footer", footer);
  suggestPeruSite();

  // Elegir país en el selector cuenta como decisión: el aviso no vuelve.
  document.addEventListener("click", function (event) {
    var option = event.target.closest && event.target.closest(".country-switch-option[data-country]");
    if (!option) {
      return;
    }
    try {
      window.localStorage.setItem("clickie_country_choice", option.getAttribute("data-country"));
    } catch (error) {
      // Sin almacenamiento disponible.
    }
  });

  // ─── Aviso "¿Estás en Perú?" ──────────────────────────────────────
  // GitHub Pages no sabe desde qué país llega la visita, así que se usa la
  // zona horaria del navegador. No redirige: solo sugiere, y recuerda la
  // elección para no volver a mostrarse.
  // Para probarlo desde Chile: agregar ?probar_aviso_pe=1 a la URL.
  function suggestPeruSite() {
    var CHOICE_KEY = "clickie_country_choice";
    var forceTest = currentUrl.searchParams.get("probar_aviso_pe") === "1";
    var timeZone = "";

    try {
      timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (error) {
      timeZone = "";
    }

    var looksLikePeru = timeZone === "America/Lima";
    var alreadyChose = false;

    try {
      alreadyChose = !!window.localStorage.getItem(CHOICE_KEY);
    } catch (error) {
      alreadyChose = false;
    }

    if (country.code !== "cl" || (!forceTest && (!looksLikePeru || alreadyChose))) {
      return;
    }

    function remember(choice) {
      try {
        window.localStorage.setItem(CHOICE_KEY, choice);
      } catch (error) {
        // Sin almacenamiento: el aviso puede volver a aparecer.
      }
    }

    function track(action) {
      if (window.clickieAnalytics) {
        window.clickieAnalytics.trackEvent("country_suggestion", window.clickieAnalytics.getPageContext({
          suggestion_action: action,
          suggested_country: "pe"
        }));
      }
    }

    var peru = COUNTRIES.pe;
    var notice = document.createElement("div");
    notice.className = "country-suggest";
    notice.setAttribute("role", "region");
    notice.setAttribute("aria-label", "Sugerencia de país");
    notice.innerHTML = ""
      + "<span class=\"metric-flag " + peru.flagClass + " country-switch-flag\" aria-hidden=\"true\"></span>"
      + "<p class=\"country-suggest-text\">¿Estás en Perú? Tenemos una versión para ti.</p>"
      + "<a class=\"btn btn-primary btn-sm country-suggest-go\" href=\"" + countrySwitchUrl("pe") + "\" hreflang=\"" + peru.hreflang + "\">Ver Clickie Perú</a>"
      + "<button type=\"button\" class=\"country-suggest-stay\">Seguir en Chile</button>"
      + "<button type=\"button\" class=\"country-suggest-close\" aria-label=\"Cerrar aviso\"><i class=\"fa-solid fa-xmark\" aria-hidden=\"true\"></i></button>";

    function dismiss(choice) {
      remember(choice);
      track(choice === "pe" ? "accept" : "dismiss");
      notice.classList.remove("is-visible");
      window.setTimeout(function () {
        notice.remove();
      }, 300);
    }

    notice.querySelector(".country-suggest-go").addEventListener("click", function () {
      remember("pe");
      track("accept");
    });
    notice.querySelector(".country-suggest-stay").addEventListener("click", function () {
      dismiss("cl");
    });
    notice.querySelector(".country-suggest-close").addEventListener("click", function () {
      dismiss("cl");
    });

    function placeBelowNavbar() {
      var navbar = document.querySelector(".navbar");
      var bottom = navbar ? Math.max(0, navbar.getBoundingClientRect().bottom) : 0;
      notice.style.setProperty("--country-suggest-top", Math.round(bottom + 12) + "px");
    }

    document.body.appendChild(notice);
    placeBelowNavbar();
    window.addEventListener("scroll", placeBelowNavbar, { passive: true });
    window.addEventListener("resize", placeBelowNavbar);
    window.setTimeout(function () {
      placeBelowNavbar();
      notice.classList.add("is-visible");
      track("shown");
    }, 600);
  }
})();
