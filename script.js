// === CONFIGURAÇÕES & DADOS ===
const WHATSAPP_LOJA = "5518996605580";

// Preencha para ativar. 0 = domingo ... 6 = sábado. Dia sem linha = fechado.
// Exemplo: { 2: ['09:00', '18:00'], 6: ['09:00', '13:00'] }
const HORARIOS = {};
const produtos = [
  {
    id: 1,
    nome: "Pudim Tradicional 120g",
    categoria: "individual",
    tag: "Mais Pedido",
    descricao: "Receita clássica de leite condensado, textura aveludada e calda de caramelo dourado feita na panela.",
    preco: 11.50,
    imagem: "pudim-individual-120g.jpeg"
  },
  {
    id: 2,
    nome: "Pudim Tradicional 250g",
    categoria: "tradicional",
    tag: "Serve 8 a 10 fatias",
    descricao: "Ideal para reuniões em família, almoço de domingo e comemorações. Acompanha calda extra artesanal.",
    preco: 23.50,
    imagem: "pudim-250g.jpeg"
  },
  {
    id: 3,
    nome: "Pudim Tradicional 1,2kg",
    categoria: "especiais",
    tag: "Tamanho festa",
    descricao: "Forma grande de 1,2kg do nosso pudim tradicional, cremoso e sem furinhos, para festas e almoços em família.",
    preco: 65.00,
    imagem: "pudim-1.200kg.jpeg"
  },
  {
    id: 4,
    nome: "Caixa de Brigadeiros Gourmet",
    categoria: "brigadeiros",
    tag: "Preço a confirmar",
    descricao: "Caixa com 10 brigadeiros gourmet sortidos.",
    preco: 30.00, // PREÇO PROVISÓRIO: trocar pelo valor real
    imagem: "caixa-brigadeiros.jpg"
  }
];

const PRECOS_REFERENCIA_EVENTO = {
  "Potinho 120g": 11.50,
  "Tradicional 250g": 23.50,
  "Forma 1,2kg": 65.00
};

const depoimentos = [
  {
    estrelas: "★★★★★",
    texto: "O pudim mais cremoso que já provei! Bem lisinho, sem furinhos e a calda no ponto certo, nada enjoativa.",
    autor: "Mariana Souza",
    origem: "Cliente via Instagram"
  },
  {
    estrelas: "★★★★★",
    texto: "Pedi o tamanho família para o almoço de domingo e não sobrou nem um pedaço. Atendimento super rápido!",
    autor: "Carlos Henrique",
    origem: "Cliente via WhatsApp"
  },
  {
    estrelas: "★★★★★",
    texto: "A caixa degustação é maravilhosa para dar de presente. Embalagem linda e cada sabor mais gostoso que o outro.",
    autor: "Fernanda Lima",
    origem: "Cliente via Instagram"
  }
];

let categoriaAtual = 'todos';
let carrinho = JSON.parse(localStorage.getItem('querido_pudim_cart')) || [];
carrinho = carrinho.flatMap(item => {
  const atual = produtos.find(p => p.id === item.id);
  return atual ? [{ ...atual, qtd: item.qtd }] : [];
});
let modalProdutoId = null;
let modalQtd = 1;
let toastTimer = null;

let slideAtual = 0;
let autoplayTimer = null;

function formatarMoeda(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// === HEADER & SCROLL REVEAL ===
window.addEventListener('scroll', () => {
  document.getElementById('header').classList.toggle('scrolled', window.scrollY > 12);
});

const cardObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry, index) => {
    if (entry.isIntersecting) {
      setTimeout(() => entry.target.classList.add('visible'), index * 70);
      cardObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

// === CATÁLOGO & FILTROS ===
function aplicarFiltros() {
  const termo = document.getElementById('search-input').value.toLowerCase().trim();
  const catalog = document.getElementById('catalog');
  catalog.innerHTML = '';

  const filtrados = produtos.filter(p => {
    const matchCategoria = categoriaAtual === 'todos' || p.categoria.toLowerCase() === categoriaAtual;
    const matchBusca = p.nome.toLowerCase().includes(termo) || p.descricao.toLowerCase().includes(termo);
    return matchCategoria && matchBusca;
  });

  if (filtrados.length === 0) {
    catalog.innerHTML = '<div class="empty-state">Nenhum doce encontrado. Tente outra busca ou toque em "Todos".</div>';
    return;
  }

  filtrados.forEach(prod => {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div class="card-img-wrap" onclick="abrirModal(${prod.id})">
        <img src="${prod.imagem}" alt="${prod.nome}" loading="lazy">
        <span class="card-badge-float">${prod.tag}</span>
      </div>
      <div class="card-body">
        <div>
          <h3 onclick="abrirModal(${prod.id})">${prod.nome}</h3>
          <p>${prod.descricao}</p>
        </div>
        <div class="card-footer">
          <span class="price">${formatarMoeda(prod.preco)}</span>
          <button class="add-btn" onclick="adicionarAoCarrinho(${prod.id}, 1)">+ Adicionar</button>
        </div>
      </div>
    `;
    catalog.appendChild(card);
    cardObserver.observe(card);
  });
}

function filterProducts(categoria, btn) {
  categoriaAtual = categoria.toLowerCase();
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  aplicarFiltros();
}

// === EVENTOS & ORÇAMENTO ===
function atualizarEstimativaEvento() {
  const qtd = Math.max(1, Number(document.getElementById('quote-qty').value) || 0);
  const formato = document.getElementById('quote-format').value;
  const unitario = PRECOS_REFERENCIA_EVENTO[formato] || 0;

  document.getElementById('quote-summary').innerText = `${qtd}x ${formato}`;
  document.getElementById('quote-estimate').innerText = formatarMoeda(qtd * unitario);
}

function enviarOrcamentoWhatsApp(event) {
  event.preventDefault();

  const nome = document.getElementById('quote-name').value.trim();
  const tipo = document.getElementById('quote-type').value;
  const qtd = Math.max(1, Number(document.getElementById('quote-qty').value) || 0);
  const formato = document.getElementById('quote-format').value;
  const data = document.getElementById('quote-date').value;
  const retirada = document.getElementById('quote-fulfillment').value;
  const obs = document.getElementById('quote-notes').value.trim();
  const estimativa = (PRECOS_REFERENCIA_EVENTO[formato] || 0) * qtd;

  const dataFormatada = data ? data.split('-').reverse().join('/') : 'A combinar';

  let mensagem = `*Orçamento Evento / Buffet - Querido Pudim*\n`;
  mensagem += `*Cliente:* ${nome}\n`;
  mensagem += `*Tipo:* ${tipo}\n`;
  mensagem += `*Quantidade:* ${qtd} unidades\n`;
  mensagem += `*Formato:* ${formato}\n`;
  mensagem += `*Data:* ${dataFormatada}\n`;
  mensagem += `*Logística:* ${retirada}\n`;
  mensagem += `*Prévia de tabela:* ${formatarMoeda(estimativa)} (sujeita a condição por volume)\n`;
  if (obs) {
    mensagem += `*Observações:* ${obs}\n`;
  }

  const url = `https://wa.me/${WHATSAPP_LOJA}?text=${encodeURIComponent(mensagem)}`;
  window.open(url, '_blank');
}

// === CARROSSEL DE DEPOIMENTOS ===
function renderizarDepoimentos() {
  const track = document.getElementById('carousel-track');
  const dots = document.getElementById('carousel-dots');

  track.innerHTML = depoimentos.map(d => `
    <div class="testimonial-slide">
      <div class="stars">${d.estrelas}</div>
      <p class="testimonial-text">"${d.texto}"</p>
      <div class="testimonial-author">${d.autor}</div>
      <div class="testimonial-source">${d.origem}</div>
    </div>
  `).join('');

  dots.innerHTML = depoimentos.map((_, idx) => `
    <button class="dot ${idx === 0 ? 'active' : ''}" onclick="irParaSlide(${idx})" aria-label="Ir para depoimento ${idx + 1}"></button>
  `).join('');

  iniciarAutoplay();

  const wrapper = document.getElementById('carousel-wrapper');
  wrapper.addEventListener('mouseenter', () => clearInterval(autoplayTimer));
  wrapper.addEventListener('mouseleave', iniciarAutoplay);
}

function atualizarCarrossel() {
  const track = document.getElementById('carousel-track');
  track.style.transform = `translateX(-${slideAtual * 100}%)`;

  document.querySelectorAll('.dot').forEach((dot, idx) => {
    dot.classList.toggle('active', idx === slideAtual);
  });
}

function mudarSlide(delta) {
  slideAtual = (slideAtual + delta + depoimentos.length) % depoimentos.length;
  atualizarCarrossel();
  reiniciarAutoplay();
}

function irParaSlide(indice) {
  slideAtual = indice;
  atualizarCarrossel();
  reiniciarAutoplay();
}

function iniciarAutoplay() {
  clearInterval(autoplayTimer);
  autoplayTimer = setInterval(() => {
    slideAtual = (slideAtual + 1) % depoimentos.length;
    atualizarCarrossel();
  }, 5000);
}

function reiniciarAutoplay() {
  clearInterval(autoplayTimer);
  iniciarAutoplay();
}

// === MODAL DE DETALHES ===
function abrirModal(id) {
  const prod = produtos.find(p => p.id === id);
  if (!prod) return;
  modalProdutoId = id;
  modalQtd = 1;

  document.getElementById('modal-img').src = prod.imagem;
  document.getElementById('modal-title').innerText = prod.nome;
  document.getElementById('modal-desc').innerText = prod.descricao;
  atualizarBotaoModal();

  document.getElementById('product-modal').classList.add('open');
}

function changeModalQty(delta) {
  modalQtd = Math.max(1, modalQtd + delta);
  atualizarBotaoModal();
}

function atualizarBotaoModal() {
  const prod = produtos.find(p => p.id === modalProdutoId);
  if (!prod) return;
  document.getElementById('modal-qty-val').innerText = modalQtd;
  const btn = document.getElementById('modal-add-btn');
  btn.innerText = `Adicionar • ${formatarMoeda(prod.preco * modalQtd)}`;
  btn.onclick = () => {
    adicionarAoCarrinho(prod.id, modalQtd);
    closeModal();
  };
}

function closeModal() {
  document.getElementById('product-modal').classList.remove('open');
}

function closeModalOnOutside(e) {
  if (e.target.id === 'product-modal') closeModal();
}

// === TOAST ===
function mostrarToast(msg) {
  const toast = document.getElementById('toast');
  toast.innerText = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

// === CARRINHO & CHECKOUT ===
function adicionarAoCarrinho(id, quantidade = 1) {
  const produto = produtos.find(p => p.id === id);
  const itemExistente = carrinho.find(item => item.id === id);

  if (itemExistente) {
    itemExistente.qtd += quantidade;
  } else {
    carrinho.push({ ...produto, qtd: quantidade });
  }

  const cartBtn = document.getElementById('cart-btn-header');
  cartBtn.classList.remove('bump');
  void cartBtn.offsetWidth;
  cartBtn.classList.add('bump');

  mostrarToast(`✅ ${quantidade}x ${produto.nome} na sacola!`);
  atualizarCarrinho();
}

function alterarQtd(id, delta) {
  const item = carrinho.find(i => i.id === id);
  if (!item) return;
  item.qtd += delta;
  if (item.qtd <= 0) {
    carrinho = carrinho.filter(i => i.id !== id);
  }
  atualizarCarrinho();
}

function atualizarCarrinho() {
  localStorage.setItem('querido_pudim_cart', JSON.stringify(carrinho));

  const container = document.getElementById('cart-items');
  const countEl = document.getElementById('cart-count');
  const totalEl = document.getElementById('cart-total');
  const floatBar = document.getElementById('floating-cart-bar');

  const totalItens = carrinho.reduce((acc, item) => acc + item.qtd, 0);
  const totalValor = carrinho.reduce((acc, item) => acc + (item.preco * item.qtd), 0);

  countEl.innerText = totalItens;
  totalEl.innerText = formatarMoeda(totalValor);

  document.getElementById('floating-cart-count').innerText =
    totalItens === 1 ? '1 item na sacola' : `${totalItens} itens na sacola`;
  document.getElementById('floating-cart-total').innerText =
    `Ver Sacola • ${formatarMoeda(totalValor)}`;

  floatBar.classList.toggle('show', totalItens > 0);

  if (carrinho.length === 0) {
    container.innerHTML = '<p style="color: var(--text-muted); text-align: center; margin-top: 20px;">Sua sacola está vazia.</p>';
    return;
  }

  container.innerHTML = carrinho.map(item => `
    <div class="cart-item">
      <div>
        <strong style="font-size: 0.9rem;">${item.nome}</strong>
        <div style="font-size: 0.82rem; color: var(--text-muted);">${formatarMoeda(item.preco * item.qtd)}</div>
      </div>
      <div class="qty-controls">
        <button class="qty-btn" onclick="alterarQtd(${item.id}, -1)">-</button>
        <span>${item.qtd}</span>
        <button class="qty-btn" onclick="alterarQtd(${item.id}, 1)">+</button>
        <button class="remove-btn" onclick="alterarQtd(${item.id}, -${item.qtd})">Remover</button>
      </div>
    </div>
  `).join('');
}

function toggleCart() {
  document.getElementById('cart-overlay').classList.toggle('open');
}

function closeCartOnOutside(e) {
  if (e.target.id === 'cart-overlay') toggleCart();
}

function toggleAddress() {
  const tipo = document.getElementById('delivery-type').value;
  document.getElementById('client-address').style.display = tipo === 'Entrega' ? 'block' : 'none';
  const nota = document.getElementById('fee-note');
  nota.style.display = tipo === 'Entrega' ? 'block' : 'none';
}

function toggleChangeField() {
  const pag = document.getElementById('payment-method').value;
  document.getElementById('change-for').style.display = pag === 'Dinheiro' ? 'block' : 'none';
}

function salvarDadosCliente() {
  const dados = {
    nome: document.getElementById('client-name').value,
    endereco: document.getElementById('client-address').value
  };
  localStorage.setItem('querido_pudim_cliente', JSON.stringify(dados));
}

function carregarDadosCliente() {
  const salvo = JSON.parse(localStorage.getItem('querido_pudim_cliente'));
  if (!salvo) return;
  if (salvo.nome) document.getElementById('client-name').value = salvo.nome;
  if (salvo.endereco) document.getElementById('client-address').value = salvo.endereco;
}

function sendWhatsApp() {
  if (carrinho.length === 0) {
    alert('Adicione pelo menos um doce na sacola antes de finalizar!');
    return;
  }

  const nome = document.getElementById('client-name').value.trim();
  const tipo = document.getElementById('delivery-type').value;
  const endereco = document.getElementById('client-address').value.trim();
  const pagamento = document.getElementById('payment-method').value;
  const troco = document.getElementById('change-for').value.trim();
  const obs = document.getElementById('order-notes').value.trim();

  const campoData = document.getElementById('order-date');
  if (campoData.value && campoData.value < campoData.min) {
    alert('Escolha uma data a partir de hoje.');
    return;
  }
  if (!nome) {
    alert('Por favor, informe seu nome.');
    return;
  }
  if (tipo === 'Entrega' && !endereco) {
    alert('Por favor, informe o endereço para entrega.');
    return;
  }

  let mensagem = `*Novo Pedido - Querido Pudim*\n`;
  mensagem += `*Cliente:* ${nome}\n\n`;
  mensagem += `*Itens do Pedido:*\n`;

  let total = 0;
  carrinho.forEach(item => {
    const subtotal = item.preco * item.qtd;
    total += subtotal;
    mensagem += `• ${item.qtd}x ${item.nome} - ${formatarMoeda(subtotal)}\n`;
  });

  mensagem += `\n*Tipo:* ${tipo}\n`;
  if (tipo === 'Entrega') {
    mensagem += `*Endereço:* ${endereco}\n`;
  }
  const quando = document.getElementById('order-date').value;
  mensagem += `*Para quando:* ${quando ? quando.split('-').reverse().join('/') : 'O quanto antes'}\n`;
  mensagem += `*Pagamento:* ${pagamento}`;
  if (pagamento === 'Dinheiro' && troco) {
    mensagem += ` (Troco para ${troco})`;
  }
  mensagem += `\n`;
  if (obs) {
    mensagem += `*Obs:* ${obs}\n`;
  }
  mensagem += `\n*Total dos itens:* ${formatarMoeda(total)}`;
  if (tipo === 'Entrega') mensagem += `\n*Entrega:* R$ 6,00 na cidade; outras cidades a combinar`;

  const url = `https://wa.me/${WHATSAPP_LOJA}?text=${encodeURIComponent(mensagem)}`;
  window.open(url, '_blank');
}

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  closeModal();
  document.getElementById('cart-overlay').classList.remove('open');
});

// === INICIALIZAÇÃO ===
const hoje = new Date();
hoje.setMinutes(hoje.getMinutes() - hoje.getTimezoneOffset());
document.getElementById('quote-date').min = hoje.toISOString().slice(0, 10);
document.getElementById('order-date').min = document.getElementById('quote-date').min;
carregarDadosCliente();
aplicarFiltros();
atualizarEstimativaEvento();
renderizarDepoimentos();
atualizarCarrinho();

// === ANIMAÇÕES ===
const revelador = new IntersectionObserver(entradas => {
  entradas.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visivel');
    revelador.unobserve(e.target);
  });
}, { rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.how-section, .how-section li, .section-header, .event-photo-card, .highlight-box, .quote-card, .carousel-wrapper')
  .forEach(el => {
    el.classList.add('revelar');
    revelador.observe(el);
  });

// Arrastar os depoimentos com o dedo
let toqueX = 0;
const areaDepoimentos = document.getElementById('carousel-wrapper');
areaDepoimentos.addEventListener('touchstart', e => { toqueX = e.touches[0].clientX; }, { passive: true });
areaDepoimentos.addEventListener('touchend', e => {
  const distancia = e.changedTouches[0].clientX - toqueX;
  if (Math.abs(distancia) > 50) mudarSlide(distancia < 0 ? 1 : -1);
}, { passive: true });

// === TELAS ===
function mostrarTela() {
  const destino = location.hash.slice(1);
  let tela = destino === 'eventos-buffets' ? 'eventos' : destino;
  if (!['eventos', 'videos', 'depoimentos', 'contato'].includes(tela)) tela = 'inicio';

  document.querySelectorAll('[data-tela]').forEach(el => { el.hidden = el.dataset.tela !== tela; });
  document.querySelectorAll('.menu a').forEach(a => a.classList.toggle('ativa', a.hash === '#' + tela));

  if (destino === 'controls') document.getElementById('controls').scrollIntoView();
  else window.scrollTo({ top: 0, behavior: 'instant' });
}
window.addEventListener('hashchange', mostrarTela);
mostrarTela();

// === ABERTO OU FECHADO ===
function atualizarStatus() {
  if (!Object.keys(HORARIOS).length) return;
  const agora = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  const hora = agora.toTimeString().slice(0, 5);
  const faixa = HORARIOS[agora.getDay()];
  const aberto = !!faixa && hora >= faixa[0] && hora < faixa[1];
  const status = document.querySelector('.brand span');
  status.textContent = aberto ? 'Aberto agora' : 'Fechado, deixe seu pedido';
  status.classList.toggle('fechado', !aberto);
}
atualizarStatus();
setInterval(atualizarStatus, 60000);

// === INSTALAR NA TELA INICIAL ===
let pedidoInstalacao = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedidoInstalacao = e; });
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) {
  document.getElementById('instalar-area').hidden = true;
}
document.getElementById('instalar-btn').addEventListener('click', async () => {
  if (pedidoInstalacao) {
    pedidoInstalacao.prompt();
    pedidoInstalacao = null;
    return;
  }
  const dica = document.getElementById('instalar-dica');
  dica.textContent = /iphone|ipad/i.test(navigator.userAgent)
    ? 'No iPhone: toque em Compartilhar e depois em "Adicionar à Tela de Início".'
    : 'Abra o menu do navegador e escolha "Instalar app" ou "Adicionar à tela inicial".';
  dica.hidden = false;
});

// === CARROSSEL DE VÍDEOS ===
const trilhoVideos = document.getElementById('videos-track');
const cartoesVideo = [...trilhoVideos.children];
let videoAtual = 0;

function mostrarVideo(i) {
  videoAtual = (i + cartoesVideo.length) % cartoesVideo.length;
  cartoesVideo.forEach((c, n) => c.classList.toggle('ativo', n === videoAtual));
  trilhoVideos.style.transform = `translateX(calc(50% - var(--w) / 2 - ${videoAtual} * (var(--w) + 12px)))`;
}
function mudarVideo(passo) { mostrarVideo(videoAtual + passo); }

cartoesVideo.forEach((c, n) => c.addEventListener('click', () => { if (n !== videoAtual) mostrarVideo(n); }));
let inicioVideo = 0;
trilhoVideos.addEventListener('touchstart', e => { inicioVideo = e.touches[0].clientX; }, { passive: true });
trilhoVideos.addEventListener('touchend', e => {
  const d = e.changedTouches[0].clientX - inicioVideo;
  if (Math.abs(d) > 40) mudarVideo(d < 0 ? 1 : -1);
}, { passive: true });
mostrarVideo(1); // começa no do meio, com um borrado de cada lado
