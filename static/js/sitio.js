/* Interacciones básicas del sitio (menú, desplegables y avisos) y los ajustes
   de accesibilidad pensados para vecinas y vecinos mayores. No usa librerías. */
(function () {
  var raiz = document.documentElement;
  var CLAVES = { texto: "jv-texto-grande", contraste: "jv-alto-contraste", fuente: "jv-escala-fuente" };
  var NIVELES_FUENTE = {
    "-1": "14.5px",
    "0": "16px",
    "1": "18px",
    "2": "20.5px",
    "3": "23px"
  };
  var MIN_NIVEL = -1;
  var MAX_NIVEL = 3;

  function leer(clave) {
    try { return window.localStorage.getItem(clave) === "1"; } catch (e) { return false; }
  }

  function guardar(clave, valor) {
    try { window.localStorage.setItem(clave, valor ? "1" : "0"); } catch (e) { /* sin almacenamiento */ }
  }

  function leerNivelFuente() {
    try {
      var val = window.localStorage.getItem(CLAVES.fuente);
      if (val !== null) {
        var num = parseInt(val, 10);
        if (!isNaN(num) && num >= MIN_NIVEL && num <= MAX_NIVEL) return num;
      }
      if (leer(CLAVES.texto)) return 2;
    } catch (e) {}
    return 0;
  }

  function guardarNivelFuente(nivel) {
    try { window.localStorage.setItem(CLAVES.fuente, String(nivel)); } catch (e) {}
  }

  function aplicarPreferencias() {
    var nivel = leerNivelFuente();
    raiz.style.fontSize = NIVELES_FUENTE[String(nivel)] || "16px";
    raiz.classList.toggle("texto-grande", nivel >= 2);
    raiz.classList.toggle("alto-contraste", leer(CLAVES.contraste));
  }

  function cerrarDesplegables(excepto) {
    var abiertos = document.querySelectorAll(".dropdown-menu.show");
    for (var i = 0; i < abiertos.length; i++) {
      if (abiertos[i] !== excepto) abiertos[i].classList.remove("show");
    }
  }

  document.addEventListener("click", function (evento) {
    var objetivo = evento.target;

    // Accesibilidad
    var botonAccesible = objetivo.closest("[data-accion]");
    if (botonAccesible) {
      var accion = botonAccesible.getAttribute("data-accion");
      var nivelActual = leerNivelFuente();
      if (accion === "texto-aumentar") {
        if (nivelActual < MAX_NIVEL) guardarNivelFuente(nivelActual + 1);
      } else if (accion === "texto-reducir") {
        if (nivelActual > MIN_NIVEL) guardarNivelFuente(nivelActual - 1);
      } else if (accion === "texto-normal" || accion === "reiniciar") {
        guardarNivelFuente(0);
        guardar(CLAVES.texto, false);
      } else if (accion === "texto-grande") {
        guardarNivelFuente(nivelActual === 2 ? 0 : 2);
      } else if (accion === "alto-contraste") {
        guardar(CLAVES.contraste, !leer(CLAVES.contraste));
      }
      aplicarPreferencias();
      return;
    }

    // Menú principal en el teléfono
    var boton = objetivo.closest("[data-bs-toggle='collapse']");
    if (boton) {
      evento.preventDefault();
      var destino = document.querySelector(boton.getAttribute("data-bs-target"));
      if (destino) destino.classList.toggle("show");
      return;
    }

    // Menús desplegables
    var enlace = objetivo.closest("[data-bs-toggle='dropdown']");
    if (enlace) {
      evento.preventDefault();
      var menu = enlace.parentNode.querySelector(".dropdown-menu");
      if (menu) {
        var estaAbierto = menu.classList.contains("show");
        cerrarDesplegables(null);
        if (!estaAbierto) menu.classList.add("show");
      }
      return;
    }

    // Cerrar avisos
    var cerrar = objetivo.closest("[data-bs-dismiss='alert']");
    if (cerrar) {
      var aviso = cerrar.closest(".alert");
      if (aviso && aviso.parentNode) aviso.parentNode.removeChild(aviso);
      return;
    }

    // Modales (abrir)
    var btnAbrirModal = objetivo.closest("[data-bs-toggle='modal']");
    if (btnAbrirModal) {
      evento.preventDefault();
      var idModal = btnAbrirModal.getAttribute("data-bs-target");
      if (idModal) {
        var modal = document.querySelector(idModal);
        if (modal) {
          modal.classList.add("show");
          modal.style.display = "block";
          modal.removeAttribute("aria-hidden");
          modal.setAttribute("aria-modal", "true");
          document.body.classList.add("modal-open");
          var tel = modal.querySelector("input, button");
          if (tel) tel.focus();
        }
      }
      return;
    }

    // Modales (cerrar con botón dismiss o backdrop)
    var btnCerrarModal = objetivo.closest("[data-bs-dismiss='modal']");
    if (btnCerrarModal) {
      evento.preventDefault();
      var modalCerrar = btnCerrarModal.closest(".modal");
      if (modalCerrar) {
        modalCerrar.classList.remove("show");
        modalCerrar.style.display = "none";
        modalCerrar.setAttribute("aria-hidden", "true");
        modalCerrar.removeAttribute("aria-modal");
        document.body.classList.remove("modal-open");
      }
      return;
    }

    if (objetivo.classList.contains("modal")) {
      objetivo.classList.remove("show");
      objetivo.style.display = "none";
      objetivo.setAttribute("aria-hidden", "true");
      objetivo.removeAttribute("aria-modal");
      document.body.classList.remove("modal-open");
      return;
    }

    if (!objetivo.closest(".dropdown")) cerrarDesplegables(null);
  });

  document.addEventListener("keydown", function (evento) {
    if (evento.key === "Escape") {
      cerrarDesplegables(null);
      var modales = document.querySelectorAll(".modal.show");
      for (var i = 0; i < modales.length; i++) {
        modales[i].classList.remove("show");
        modales[i].style.display = "none";
        modales[i].setAttribute("aria-hidden", "true");
        modales[i].removeAttribute("aria-modal");
      }
      document.body.classList.remove("modal-open");
    }
  });

  // Formateo automático uniforme para prefijo chileno (+569) en todos los campos telefónicos
  function formatearTelInput(input) {
    if (!input) return;
    if (!input.placeholder || input.placeholder === "") {
      input.placeholder = "+569XXXXXXXX";
    }
    input.addEventListener("focus", function () {
      if (!this.value || this.value.trim() === "") {
        this.value = "+569";
      }
    });
    input.addEventListener("input", function () {
      var val = this.value;
      if (!val) return;
      if (!val.startsWith("+569")) {
        var soloNums = val.replace(/[^\d]/g, "");
        if (soloNums.startsWith("569")) {
          this.value = "+" + soloNums;
        } else if (soloNums.startsWith("9")) {
          this.value = "+56" + soloNums;
        } else if (soloNums.length > 0) {
          this.value = "+569" + soloNums;
        }
      }
    });
    input.addEventListener("blur", function () {
      if (this.value.trim() === "+569" && !this.required) {
        this.value = "";
      }
    });
  }

  function inicializarTelefonos() {
    var selectores = 'input[type="tel"], input[name="telefono"], input[name="whatsapp"], input[id="telefono"], input[id="whatsapp"]';
    var telInputs = document.querySelectorAll(selectores);
    for (var i = 0; i < telInputs.length; i++) {
      formatearTelInput(telInputs[i]);
    }
  }

  function normalizarTextoBusqueda(texto) {
    if (!texto) return "";
    var str = String(texto).toLowerCase();
    if (typeof str.normalize === "function") {
      str = str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return str.trim();
  }

  function inicializarFiltrosPanel() {
    // 1. Filtro en tiempo real: Permisos de Coordinación
    var inputCoord = document.getElementById("filtro-nombre-coordinador");
    var btnLimpiarCoord = document.getElementById("btn-limpiar-coordinador");
    var avisoSinCoord = document.getElementById("sin-coordinadores-filtro");
    var tarjetasCoord = document.querySelectorAll("[data-coordinador-card]");

    if (inputCoord && tarjetasCoord.length > 0) {
      var filtrarCoordinadores = function () {
        var termino = normalizarTextoBusqueda(inputCoord.value);
        var visibles = 0;
        for (var i = 0; i < tarjetasCoord.length; i++) {
          var tarjeta = tarjetasCoord[i];
          var nombre = normalizarTextoBusqueda(tarjeta.getAttribute("data-nombre"));
          var coincide = !termino || nombre.indexOf(termino) !== -1;
          tarjeta.classList.toggle("d-none", !coincide);
          if (coincide) visibles++;
        }
        if (avisoSinCoord) {
          avisoSinCoord.classList.toggle("d-none", visibles > 0);
        }
      };

      inputCoord.addEventListener("input", filtrarCoordinadores);
      inputCoord.addEventListener("search", filtrarCoordinadores);

      if (btnLimpiarCoord) {
        btnLimpiarCoord.addEventListener("click", function () {
          inputCoord.value = "";
          filtrarCoordinadores();
          inputCoord.focus();
        });
      }
    }

    // 2. Filtros combinados en tiempo real: Usuarios del sistema
    var inputNombreUsuario = document.getElementById("filtro-usuario-nombre");
    var selectPerfilUsuario = document.getElementById("filtro-usuario-perfil");
    var selectAprobacionUsuario = document.getElementById("filtro-usuario-aprobacion");
    var selectActivoUsuario = document.getElementById("filtro-usuario-activo");
    var btnLimpiarUsuarios = document.getElementById("btn-limpiar-filtros-usuarios");
    var numeroUsuariosEl = document.getElementById("numero-usuarios-encontrados");
    var filaSinUsuarios = document.getElementById("fila-sin-usuarios-filtro");
    var filasUsuarios = document.querySelectorAll("[data-usuario-fila]");

    if (inputNombreUsuario && selectPerfilUsuario && selectAprobacionUsuario && selectActivoUsuario) {
      // Agregar dinámicamente otros perfiles que existan en los registros si no están en el selector
      var perfilesExistentes = {};
      for (var p = 0; p < selectPerfilUsuario.options.length; p++) {
        var valOpt = normalizarTextoBusqueda(selectPerfilUsuario.options[p].value);
        if (valOpt) perfilesExistentes[valOpt] = true;
      }
      for (var r = 0; r < filasUsuarios.length; r++) {
        var rolFila = (filasUsuarios[r].getAttribute("data-rol") || "").trim();
        var rolNorm = normalizarTextoBusqueda(rolFila);
        if (rolNorm && !perfilesExistentes[rolNorm]) {
          perfilesExistentes[rolNorm] = true;
          var nuevaOpcion = document.createElement("option");
          nuevaOpcion.value = rolFila;
          nuevaOpcion.textContent = rolFila.charAt(0).toUpperCase() + rolFila.slice(1).replace(/_/g, " ");
          selectPerfilUsuario.appendChild(nuevaOpcion);
        }
      }

      var filtrarUsuarios = function () {
        var terminoNombre = normalizarTextoBusqueda(inputNombreUsuario.value);
        var filtroPerfil = normalizarTextoBusqueda(selectPerfilUsuario.value);
        var filtroAprobacion = normalizarTextoBusqueda(selectAprobacionUsuario.value);
        var filtroActivo = selectActivoUsuario.value;
        var encontrados = 0;

        for (var i = 0; i < filasUsuarios.length; i++) {
          var fila = filasUsuarios[i];
          var nombre = normalizarTextoBusqueda(fila.getAttribute("data-nombre"));
          var rol = normalizarTextoBusqueda(fila.getAttribute("data-rol"));
          var aprobacion = normalizarTextoBusqueda(fila.getAttribute("data-aprobacion"));
          var activo = fila.getAttribute("data-activo");

          var coincideNombre = !terminoNombre || nombre.indexOf(terminoNombre) !== -1;
          var coincidePerfil = !filtroPerfil || rol === filtroPerfil;
          var coincideAprobacion = !filtroAprobacion || aprobacion === filtroAprobacion;
          var coincideActivo = !filtroActivo || activo === filtroActivo;

          var mostrar = coincideNombre && coincidePerfil && coincideAprobacion && coincideActivo;
          fila.classList.toggle("d-none", !mostrar);
          if (mostrar) encontrados++;
        }

        if (numeroUsuariosEl) {
          numeroUsuariosEl.textContent = String(encontrados);
        }
        if (filaSinUsuarios && filasUsuarios.length > 0) {
          filaSinUsuarios.classList.toggle("d-none", encontrados > 0);
        }
      };

      inputNombreUsuario.addEventListener("input", filtrarUsuarios);
      inputNombreUsuario.addEventListener("search", filtrarUsuarios);
      selectPerfilUsuario.addEventListener("change", filtrarUsuarios);
      selectAprobacionUsuario.addEventListener("change", filtrarUsuarios);
      selectActivoUsuario.addEventListener("change", filtrarUsuarios);

      if (btnLimpiarUsuarios) {
        btnLimpiarUsuarios.addEventListener("click", function () {
          inputNombreUsuario.value = "";
          selectPerfilUsuario.value = "";
          selectAprobacionUsuario.value = "";
          selectActivoUsuario.value = "";
          filtrarUsuarios();
          inputNombreUsuario.focus();
        });
      }
    }
  }

  // Dirección: si la persona escribe su calle a mano, la lista deja de ser obligatoria.
  function inicializarDirecciones() {
    var otras = document.querySelectorAll("[data-calle-otra]");
    for (var i = 0; i < otras.length; i++) {
      (function (otra) {
        var lista = otra.form && otra.form.querySelector("[data-calle]");
        if (!lista) return;
        var requerida = lista.required || otra.value.trim() !== "";
        function sincronizar() {
          lista.required = requerida && otra.value.trim() === "";
        }
        otra.addEventListener("input", sincronizar);
        sincronizar();
      })(otras[i]);
    }
  }

  // Menú del panel: recuerda en este navegador qué grupos dejó abiertos la persona.
  function inicializarMenuPanel() {
    var grupos = document.querySelectorAll("[data-grupo-menu]");
    if (!grupos.length) return;
    var clave = "panelGruposAbiertos";
    var abiertos = [];
    try {
      abiertos = JSON.parse(localStorage.getItem(clave) || "[]");
    } catch (e) {
      abiertos = [];
    }
    for (var i = 0; i < grupos.length; i++) {
      (function (grupo) {
        var nombre = grupo.getAttribute("data-grupo-menu");
        if (abiertos.indexOf(nombre) !== -1) grupo.open = true;
        grupo.addEventListener("toggle", function () {
          var posicion = abiertos.indexOf(nombre);
          if (grupo.open && posicion === -1) abiertos.push(nombre);
          if (!grupo.open && posicion !== -1) abiertos.splice(posicion, 1);
          try {
            localStorage.setItem(clave, JSON.stringify(abiertos));
          } catch (e) {}
        });
      })(grupos[i]);
    }
    var actual = document.querySelector(".panel-lateral [aria-current='page']");
    if (actual && actual.scrollIntoView) actual.scrollIntoView({ block: "nearest" });
  }

  // Formularios lentos (como la carga del padrón): avisa que se está procesando
  // y evita que se envíen dos veces.
  function inicializarProcesando() {
    var formularios = document.querySelectorAll("form[data-procesando]");
    for (var i = 0; i < formularios.length; i++) {
      formularios[i].addEventListener("submit", function () {
        var formulario = this;
        var boton = formulario.querySelector("[type='submit']");
        var mensaje = formulario.querySelector("[data-mensaje-procesando]");
        window.setTimeout(function () {
          if (boton) boton.disabled = true;
        }, 0);
        if (mensaje) {
          mensaje.textContent = formulario.getAttribute("data-procesando");
          mensaje.hidden = false;
        }
      });
    }
  }

  // Lee en voz alta noticias e hitos con la voz que ya trae el celular o el computador.
  function inicializarEscuchar() {
    var botones = document.querySelectorAll("[data-escuchar]");
    if (!botones.length || !("speechSynthesis" in window)) return;
    var voz = window.speechSynthesis;
    var botonActivo = null;

    function restablecer() {
      if (botonActivo) botonActivo.textContent = botonActivo.getAttribute("data-texto-original");
      botonActivo = null;
    }

    function vozEnEspanol() {
      var voces = voz.getVoices();
      var preferidas = ["es-CL", "es-419", "es-US", "es-MX", "es-ES"];
      for (var i = 0; i < preferidas.length; i++) {
        for (var j = 0; j < voces.length; j++) {
          if (voces[j].lang.replace("_", "-") === preferidas[i]) return voces[j];
        }
      }
      for (var k = 0; k < voces.length; k++) {
        if (voces[k].lang.indexOf("es") === 0) return voces[k];
      }
      return null;
    }

    for (var i = 0; i < botones.length; i++) {
      botones[i].hidden = false;
      botones[i].setAttribute("data-texto-original", botones[i].textContent);
      botones[i].addEventListener("click", function () {
        var boton = this;
        var eraEste = botonActivo === boton;
        voz.cancel();
        restablecer();
        if (eraEste) return;
        var destino = document.querySelector(boton.getAttribute("data-escuchar"));
        if (!destino) return;
        var lectura = new SpeechSynthesisUtterance(
          (boton.getAttribute("data-titulo") || "") + ". " + destino.innerText
        );
        lectura.lang = "es-CL";
        lectura.rate = 0.9;
        var elegida = vozEnEspanol();
        if (elegida) lectura.voice = elegida;
        lectura.onend = restablecer;
        lectura.onerror = restablecer;
        botonActivo = boton;
        boton.textContent = "⏹ Detener lectura";
        voz.speak(lectura);
      });
    }
    window.addEventListener("pagehide", function () { voz.cancel(); });
  }

  // Visor de fotos: al tocar una foto de la galería se abre completa, con
  // botones para pasar a la anterior o la siguiente.
  function inicializarVisorFotos() {
    var fotos = document.querySelectorAll("[data-foto-grande]");
    if (!fotos.length || typeof HTMLDialogElement === "undefined") return;
    var visor = document.createElement("dialog");
    visor.className = "visor-foto";
    visor.setAttribute("aria-label", "Foto ampliada");
    visor.innerHTML =
      '<div class="visor-foto-barra"><span data-visor-texto></span>' +
      '<button type="button" data-visor="cerrar">✕ Cerrar</button></div>' +
      '<img class="visor-foto-img" alt="">' +
      '<div class="visor-foto-pie"><button type="button" data-visor="anterior">← Anterior</button>' +
      '<button type="button" data-visor="siguiente">Siguiente →</button></div>';
    document.body.appendChild(visor);
    var imagen = visor.querySelector("img");
    var texto = visor.querySelector("[data-visor-texto]");
    var actual = 0;

    function mostrar(indice) {
      actual = (indice + fotos.length) % fotos.length;
      var foto = fotos[actual];
      imagen.src = foto.getAttribute("data-foto-grande");
      imagen.alt = foto.getAttribute("data-foto-titulo") || "Fotografía comunitaria";
      texto.textContent = (foto.getAttribute("data-foto-titulo") || "Foto") +
        " · " + (actual + 1) + " de " + fotos.length;
    }

    for (var i = 0; i < fotos.length; i++) {
      fotos[i].addEventListener("click", (function (indice) {
        return function () { mostrar(indice); visor.showModal(); };
      })(i));
    }
    visor.addEventListener("click", function (evento) {
      var accion = evento.target.getAttribute("data-visor");
      if (accion === "cerrar" || evento.target === visor) visor.close();
      else if (accion === "anterior") mostrar(actual - 1);
      else if (accion === "siguiente") mostrar(actual + 1);
    });
    visor.addEventListener("keydown", function (evento) {
      if (evento.key === "ArrowLeft") mostrar(actual - 1);
      else if (evento.key === "ArrowRight") mostrar(actual + 1);
    });
  }

  // Parallax suave de los cerros de la portada: cada capa se mueve a distinto ritmo.
  function inicializarParallax() {
    var cerros = document.querySelector("[data-parallax]");
    if (!cerros || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var capas = cerros.querySelectorAll(".cerro-capa");
    var ritmos = [0.18, 0.1, 0.04];
    var pendiente = false;
    function mover() {
      pendiente = false;
      var bajada = Math.min(window.scrollY, 600);
      for (var i = 0; i < capas.length; i++) {
        capas[i].style.transform = "translateY(" + (bajada * ritmos[i]).toFixed(1) + "px)";
      }
    }
    window.addEventListener("scroll", function () {
      if (!pendiente) { pendiente = true; window.requestAnimationFrame(mover); }
    }, { passive: true });
  }

  function registrarAppInstalable() {
    if (!("serviceWorker" in navigator)) return;
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").catch(function () { /* el sitio funciona igual */ });
    });
  }

  function inicializarSitio() {
    inicializarParallax();
    inicializarVisorFotos();
    inicializarEscuchar();
    inicializarTelefonos();
    inicializarFiltrosPanel();
    inicializarDirecciones();
    inicializarMenuPanel();
    inicializarProcesando();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inicializarSitio);
  } else {
    inicializarSitio();
  }

  aplicarPreferencias();
  registrarAppInstalable();
})();

  // Protección anti-descarga e impresión en visor de documentos
  var visor = document.querySelector("[data-visor-protegido]");
  if (visor) {
    // Inhabilitar clic derecho
    visor.addEventListener("contextmenu", function (e) {
      e.preventDefault();
      return false;
    });

    // Inhabilitar combinaciones de guardado e impresión (Ctrl+S, Ctrl+P, Cmd+S, Cmd+P)
    window.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === "p" || e.key === "P" || e.key === "s" || e.key === "S")) {
        e.preventDefault();
        return false;
      }
    });
  }
