"use strict";

/* =====================================================================
   SALÃO DE BELEZA DO TRABALHADOR - Comportamento do site

   ÍNDICE
    0. Configuração (o que mudar com mais frequência)
    1. Utilitário de data e hora (Brasília)
    2. Cabeçalho: sombra ao rolar a página
    3. Status "Aberto/Fechado" e destaque do dia de hoje
    4. Tabela de preços: soma dos serviços marcados
    5. Botão "Copiar número"
    6. Vídeo sob demanda
    7. Animações da faixa do barbeiro (pausam fora da tela)
    8. Menu "hambúrguer" (celular e tablet)

   Segurança: o script não usa innerHTML nem eval; todo texto dinâmico entra
   com textContent. Mantenha assim ao criar novas funções.
   ===================================================================== */


/* =====================================================================
   0. CONFIGURAÇÃO
   ===================================================================== */

// Horário de funcionamento por dia da semana (0 = domingo ... 6 = sábado).
// null = fechado o dia todo. "abre" e "fecha" são horas cheias (19 = fecha às 19h).
// Ao mudar aqui, mude também a lista "Horário de funcionamento" no index.html
// e o "openingHoursSpecification" (JSON-LD) no <head>.
const HORARIOS = {
    0: null, // Domingo: fechado
    1: { abre: 8, fecha: 19 },
    2: { abre: 8, fecha: 19 },
    3: { abre: 8, fecha: 19 },
    4: { abre: 8, fecha: 19 },
    5: { abre: 8, fecha: 19 },
    6: { abre: 8, fecha: 18 }
};

// Dias em que o salão não abre (feriados, folgas). Formato: "AAAA-MM-DD".
// Exemplo: const DIAS_FECHADOS = ["2026-12-25", "2027-01-01"];
const DIAS_FECHADOS = [];

// Telefone do botão "Copiar número".
// Ao mudar, mude também os links wa.me, o texto da seção "Fale conosco" e o JSON-LD no index.html.
const TELEFONE_COPIA = "61998789868";           // só números, com DDD
const TELEFONE_EXIBIDO = "(61) 9 9878-9868";    // como aparece no botão se a cópia falhar


/* =====================================================================
   1. UTILITÁRIO DE DATA E HORA (BRASÍLIA)
   ===================================================================== */

// Pega a data e hora de Brasília, mesmo que quem acessa esteja em outro fuso horário
function agoraEmBrasilia() {
    const partes = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
        year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", hourCycle: "h23", weekday: "short"
    }).formatToParts(new Date());

    const p = {};
    partes.forEach(function (x) { p[x.type] = x.value; });

    const dias = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return {
        data: p.year + "-" + p.month + "-" + p.day,
        diaSemana: dias[p.weekday],
        hora: parseInt(p.hour, 10)
    };
}


/* =====================================================================
   2. CABEÇALHO: SOMBRA AO ROLAR A PÁGINA
   Listener "passive" + no máximo uma atualização por quadro: não trava a rolagem em TVs fracas.
   ===================================================================== */
const topo = document.getElementById("topo");
let topoAgendado = false;

function atualizarTopo() {
    topo.classList.toggle("rolou", window.scrollY > 10);
    topoAgendado = false;
}

window.addEventListener("scroll", function () {
    if (!topoAgendado) {
        topoAgendado = true;
        requestAnimationFrame(atualizarTopo);
    }
}, { passive: true });

atualizarTopo();


/* =====================================================================
   3. STATUS "ABERTO/FECHADO" E DESTAQUE DO DIA DE HOJE
   ===================================================================== */
function atualizarStatus() {
    const agora = agoraEmBrasilia();
    const horarioHoje = DIAS_FECHADOS.includes(agora.data) ? null : HORARIOS[agora.diaSemana];

    const statusSalao = document.getElementById("statusSalao");
    const statusTexto = document.getElementById("statusTexto");
    const statusExtra = document.getElementById("statusExtra");

    statusSalao.classList.remove("aberto", "fechado");

    if (horarioHoje && agora.hora >= horarioHoje.abre && agora.hora < horarioHoje.fecha) {
        statusSalao.classList.add("aberto");
        statusTexto.textContent = "Aberto agora, vá chegando!";
        statusExtra.textContent = "Fechamos às " + horarioHoje.fecha + "h";
    } else {
        statusSalao.classList.add("fechado");
        statusTexto.textContent = "Fechado agora";
        statusExtra.textContent = "Confira nossos horários abaixo";
    }
}

atualizarStatus();
setInterval(atualizarStatus, 60000);

// Destacar o dia de hoje na lista de horários (usa o data-dias de cada linha do index.html)
const diaHoje = agoraEmBrasilia().diaSemana;
const linhasHorarios = document.querySelectorAll("#listaHorarios li");

linhasHorarios.forEach(function (linha) {
    if (linha.dataset.dias.split(",").includes(String(diaHoje))) {
        linha.classList.add("hoje");
    }
});


/* =====================================================================
   4. TABELA DE PREÇOS: SOMA DOS SERVIÇOS MARCADOS
   O valor de cada serviço vem do data-preco do input no index.html.
   ===================================================================== */
const formPrecos = document.getElementById("tabelaPrecos");
const totalValor = document.getElementById("totalValor");

function calcularTotal() {
    let total = 0;
    const marcados = formPrecos.querySelectorAll("input[name='servico']:checked");

    marcados.forEach(function (campo) {
        total += parseFloat(campo.dataset.preco);
    });

    totalValor.textContent = "R$ " + total.toFixed(2).replace(".", ",");
}

formPrecos.addEventListener("change", calcularTotal);


/* =====================================================================
   5. BOTÃO "COPIAR NÚMERO"
   ===================================================================== */
const botaoCopiar = document.getElementById("botaoCopiar");

function copiarTexto(texto) {
    if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(texto);
    }
    // Plano B para navegadores/páginas sem acesso à área de transferência
    return new Promise(function (resolve, reject) {
        const campo = document.createElement("textarea");
        campo.value = texto;
        campo.setAttribute("readonly", "");
        campo.style.position = "fixed";
        campo.style.opacity = "0";
        document.body.appendChild(campo);
        campo.select();
        try {
            document.execCommand("copy") ? resolve() : reject();
        } catch (e) {
            reject(e);
        }
        document.body.removeChild(campo);
    });
}

botaoCopiar.addEventListener("click", function () {
    copiarTexto(TELEFONE_COPIA).then(function () {
        botaoCopiar.textContent = "Copiado!";
    }).catch(function () {
        botaoCopiar.textContent = TELEFONE_EXIBIDO;
    });

    setTimeout(function () {
        botaoCopiar.textContent = "Copiar número";
    }, 2500);
});


/* =====================================================================
   6. VÍDEO SOB DEMANDA
   A página abre só com a capa e o botão de Play.
   Nada de autoplay: o vídeo só baixa e toca depois do clique (leve em qualquer aparelho).
   ===================================================================== */
const videoSalao = document.getElementById("videoSalao");
const videoPlay = document.getElementById("videoPlay");
const cartaoVideo = videoSalao.closest(".celular");

function tocarVideo() {
    cartaoVideo.classList.add("tocando");        // mostra o vídeo por cima da capa
    videoSalao.muted = false;                    // com som
    videoSalao.volume = 1;
    const promessa = videoSalao.play();
    if (promessa && promessa.catch) {
        promessa.catch(function () { voltarParaCapa(); });
    }
}

// Pausa mantendo o vídeo na tela (clique no vídeo): o Play volta a aparecer
function pausarVideo() {
    videoSalao.pause();
}

// Pausa e volta para a capa (rolagem da página, fim do vídeo)
function voltarParaCapa() {
    videoSalao.pause();
    cartaoVideo.classList.remove("tocando");
}

videoPlay.addEventListener("click", tocarVideo);

videoSalao.addEventListener("click", function () {
    if (!videoSalao.paused) pausarVideo();
});

videoSalao.addEventListener("play", function () { videoPlay.classList.add("escondido"); });
videoSalao.addEventListener("pause", function () { videoPlay.classList.remove("escondido"); });

videoSalao.addEventListener("ended", function () {
    videoSalao.currentTime = 0;
    voltarParaCapa();
});

// Pausa e volta para a capa quando o vídeo estiver quase saindo da tela (menos de 20% visível)
const observadorSaidaVideo = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
        if (!entry.isIntersecting && !videoSalao.paused) {
            voltarParaCapa();
        }
    });
}, {
    threshold: 0.20 // 0.20 = pausa quando sobrar menos de 20% do vídeo visível na tela
});

observadorSaidaVideo.observe(videoSalao);


/* =====================================================================
   7. ANIMAÇÕES DA FAIXA DO BARBEIRO
   Animações infinitas pausam quando saem da tela (classe .fora, ver style.css seção 4).
   ===================================================================== */
if ("IntersectionObserver" in window) {
    const observadorAnimacao = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (entrada) {
            entrada.target.classList.toggle("fora", !entrada.isIntersecting);
        });
    });
    document.querySelectorAll(".faixa-barbeiro").forEach(function (el) { observadorAnimacao.observe(el); });
}


/* =====================================================================
   8. MENU "HAMBÚRGUER" (CELULAR E TABLET)
   ===================================================================== */
const menuToggle = document.getElementById("menuToggle");
const menuLista = document.getElementById("menuLista");

function fecharMenu() {
    topo.classList.remove("menu-aberto");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Abrir menu");
}

menuToggle.addEventListener("click", function () {
    const aberto = topo.classList.toggle("menu-aberto");
    menuToggle.setAttribute("aria-expanded", aberto);
    menuToggle.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
});

menuLista.addEventListener("click", function (e) {
    if (e.target.closest("a")) fecharMenu();
});

document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") fecharMenu();
});

// Ao voltar para a tela larga (desktop), garante o menu fechado
window.matchMedia("(min-width: 901px)").addEventListener("change", fecharMenu);
