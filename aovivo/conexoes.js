/* =====================================================
   CONEXÕES (02/12/2026) — o WhatsApp e o Instagram da imobiliária, ligados pela própria imobiliária.

   A Ti Artes virou Tech Provider da Meta (02/12/2026): o número e o Instagram ficam na conta Meta da imobiliária,
   no nome dela, e a Milla atende por eles. Esta tela mostra o estado dos dois canais e entrega o LINK DE CONEXÃO:
     - quem ainda não tem o canal: o dono e a gerência geram o link, abrem aqui mesmo ou mandam para quem tem o
       login do Facebook / do Instagram da imobiliária;
     - canal que JÁ atende: só o studio Ti Artes troca (o número antigo para de responder na hora da troca);
     - a equipe não vê esta tela.
   Quem cria o convite é o cofre (rota conexoes, _comum/conexoes.js): vale 7 dias, serve uma vez e só para a
   linha desta imobiliária. Só aparece no app cujo config.js tem `conexoes: true`.
   ===================================================== */
'use strict';

const CX = { dados: null, carregou: false, buscando: false, erro: '', gerando: '', links: {}, msg: '', msgCor: '' };
const CX_LIGADO = () => typeof APP_CONFIG !== 'undefined' && APP_CONFIG.conexoes === true && REAL();
const CX_VE = () => CX_LIGADO() && (WZ.papel === 'admin' || VE_CONTA());
const CX_NOME = { whats: 'WhatsApp', instagram: 'Instagram' };
const cxDia = s => { const d = new Date(s); return isNaN(d) ? '' : String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); };

async function cxPede(acao, extra) {
  await authEnsure();
  const r = await fetch(WZ_COFRE() + '/conexoes', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + authToken() },
    body: JSON.stringify(Object.assign({ sala: SUPA_SALA, acao }, extra || {})) });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, j: j || {} };
}
async function cxCarregar(forcar) {
  if (!CX_VE()) { CX.dados = null; CX.carregou = true; return; }
  if (CX.buscando || (CX.carregou && !forcar)) return;
  CX.buscando = true;
  try {
    const r = await cxPede('ver');
    if (r.ok) { CX.dados = r.j; CX.erro = ''; }
    else CX.erro = r.status === 403 ? 'Esta conta não vê as conexões.' : 'Não consegui ler as conexões agora.';
  } catch (e) { CX.erro = 'Sem conexão: não consegui ler as conexões.'; }
  finally { CX.buscando = false; CX.carregou = true; }
}

/* o resumo numa linha: verde com os dois ligados, âmbar com algum faltando */
function cxResumo(d) {
  if (!d) return { cor: 'cinza', titulo: 'WhatsApp e Instagram', sub: 'ver' };
  const w = d.whats && d.whats.conectado, i = d.instagram && d.instagram.conectado;
  if (w && i) return { cor: 'verde', titulo: 'WhatsApp e Instagram ligados', sub: 'ver' };
  if (!w && !i) return { cor: 'ambar', titulo: 'Ligar o WhatsApp e o Instagram', sub: 'gerar o link' };
  return { cor: 'ambar', titulo: (w ? 'WhatsApp ligado' : 'Instagram ligado') + ' · falta o ' + (w ? 'Instagram' : 'WhatsApp'), sub: 'gerar o link' };
}
function cxLinhaLado() {
  if (!CX_VE()) return '';
  const x = cxResumo(CX.dados), on = rota().tela === 'conexoes';
  return `<a class="as-lado as-${x.cor} ${on ? 'on' : ''}" href="#/conexoes" ${on ? 'aria-current="page"' : ''}><span class="as-rot">Conexões</span><b>${esc(x.titulo)}</b><small>${esc(x.sub)}</small></a>`;
}
function cxLinhaCel() {
  if (!CX_VE()) return '';
  const x = cxResumo(CX.dados);
  return `<a class="as-cel as-${x.cor}" href="#/conexoes"><span><span class="as-rot">Conexões</span><b>${esc(x.titulo)}</b></span><span class="sm">ver ›</span></a>`;
}

/* o recado pronto para mandar a quem tem o login da imobiliária */
function cxRecado(canal, link) {
  return canal === 'whats'
    ? `Oi! Este é o link para ligar o WhatsApp da ${MARCA} na Milla, a atendente com IA. Abra no computador, entre com o Facebook de quem administra a empresa e siga os passos (uns 5 minutos). O link vale 7 dias e serve uma vez: ${link}`
    : `Oi! Este é o link para ligar o Instagram da ${MARCA} na Milla, a atendente com IA. Abra, entre com o login do Instagram da imobiliária e autorize (uns 2 minutos). O link vale 7 dias e serve uma vez: ${link}`;
}

function cxCartao(canal, e, pode, estudio) {
  const lig = e && e.conectado, nome = CX_NOME[canal];
  const valor = canal === 'whats'
    ? (lig ? (e.numero || 'Número ligado') : 'Sem número')
    : (lig ? (e.usuario ? '@' + e.usuario : 'Conta ligada') : 'Sem Instagram');
  const sub = canal === 'whats'
    ? (lig ? (e.nome ? 'aparece como “' + e.nome + '”' + (e.nome_status && e.nome_status !== 'APPROVED' ? ' · nome em análise na Meta' : '') : (e.aviso ? 'não consegui ler o número na Meta agora' : 'na conta Meta da ' + MARCA)) : 'a Milla ainda não atende pelo WhatsApp da ' + MARCA)
    : (lig ? (e.vence ? 'a ligação se renova sozinha · vence em ' + cxDia(e.vence) : 'a Milla responde no direct') : 'a Milla ainda não responde no direct da ' + MARCA);
  const l = CX.links[canal], gerando = CX.gerando === canal;
  const gerar = pode
    ? `<button type="button" class="btn ${lig || l ? 'btn-line' : 'btn-navy'} btn-p" data-act="cx-link" data-canal="${canal}" ${gerando ? 'disabled' : ''}>${gerando ? 'Gerando…' : l ? 'Gerar outro link' : lig ? (canal === 'whats' ? 'Trocar o número' : 'Trocar a conta') : 'Gerar o link de conexão'}</button>`
    : (lig ? `<span class="sm">Para trocar, fale com a Ti Artes.</span>` : '');
  const caixa = l ? `<div class="cx-link">
      <label class="sm b" for="cx-l-${canal}">Link de conexão do ${nome}</label>
      <input id="cx-l-${canal}" class="inp ia-mono" type="text" readonly value="${esc(l.link)}">
      <div class="ia-acoes">
        <a class="btn btn-navy btn-p" href="${esc(l.link)}" target="_blank" rel="noopener">Abrir agora</a>
        <button type="button" class="btn btn-line btn-p" data-act="cx-copiar" data-canal="${canal}">Copiar o link</button>
        <a class="btn btn-line btn-p" href="https://wa.me/?text=${encodeURIComponent(cxRecado(canal, l.link))}" target="_blank" rel="noopener">Mandar no WhatsApp</a>
      </div>
      <span class="sm">Vale ${Number(l.vale_dias) || 7} dias e serve uma vez: quando a conexão dá certo, ele para de valer.${lig ? ' Atenção: quando o novo ' + (canal === 'whats' ? 'número' : 'Instagram') + ' for ligado, o de agora para de ser atendido pela Milla na hora.' : ''}</span>
    </div>` : '';
  const precisa = canal === 'whats'
    ? `<ul class="cx-precisa">
        <li>O Facebook de quem administra a empresa (ou do dono).</li>
        <li>Um número que receba SMS ou ligação. Pode ser o que a ${esc(MARCA)} já usa no app WhatsApp Business (versão 2.24.17 ou mais nova): ele continua no celular e a Milla atende junto. Quando alguém da equipe responde pelo celular, ela sai da conversa.</li>
        <li>Depois de ligar, a Meta cobra as mensagens no cartão da ${esc(MARCA)}, no Gerenciador do WhatsApp (as 1.000 primeiras respostas do mês são grátis).</li>
      </ul>`
    : `<ul class="cx-precisa">
        <li>A conta do Instagram tem que ser profissional (Empresa ou Criador de conteúdo). A troca é grátis e não perde nada.</li>
        <li>Quem abre o link entra com o login do Instagram da ${esc(MARCA)} e toca em Permitir.</li>
      </ul>`;
  return `<div class="as-cartao cx-cartao">
      <span class="as-pill as-${lig ? 'verde' : 'ambar'}"><i></i>${nome} · ${lig ? 'ligado' : 'não ligado'}</span>
      <div class="as-valor ${canal === 'whats' && lig ? 'num' : ''}">${esc(valor)}<small>${esc(sub)}</small></div>
      <div class="ia-acoes">${gerar}</div>
      ${caixa}
      ${!lig || estudio ? `<div><b class="sm">O que precisa para ligar</b>${precisa}</div>` : ''}
    </div>`;
}

function vConexoes() {
  const topo = `${faixaCel()}<div class="topo"><div><span class="olho">${esc(MARCA)}</span><h1>Conexões</h1></div></div>`;
  if (!CX_LIGADO() || !CX_VE()) return topo + `<div class="box"><b>${CX_LIGADO() ? 'Só o dono e a gerência da ' + esc(MARCA) + ' veem as conexões.' : 'As conexões não aparecem neste app.'}</b><div class="sm">As conversas, os leads e os imóveis continuam no menu.</div></div>`;
  if (!CX.carregou || CX.buscando && !CX.dados) return topo + '<div class="sm vazio">Carregando…</div>';
  if (CX.erro && !CX.dados) return topo + `<div class="box"><b>${esc(CX.erro)}</b><button type="button" class="btn btn-line btn-p" data-act="cx-recarregar">Tentar de novo</button></div>`;
  const d = CX.dados, pode = d.pode || {}, estudio = d.papel === 'admin';
  return `${topo}
    <p class="sm cx-intro">O WhatsApp e o Instagram ficam na conta Meta da ${esc(MARCA)}, no nome dela. A Milla atende pelos dois com o mesmo jeito, os mesmos imóveis e as mesmas regras, e os leads dos dois caem aqui no app.</p>
    <section class="cr-tela cx-tela">
      ${cxCartao('whats', d.whats, !!pode.whats, estudio)}
      ${cxCartao('instagram', d.instagram, !!pode.instagram, estudio)}
    </section>
    <div class="sm" id="cx-msg" role="status" ${CX.msgCor ? `data-cor="${esc(CX.msgCor)}"` : ''}>${esc(CX.msg)}</div>`;
}

const cxAviso = (t, cor) => { CX.msg = t; CX.msgCor = cor || ''; };
if (typeof document !== 'undefined') {
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-act]'); if (!el || !/^cx-/.test(el.dataset.act)) return;
    const a = el.dataset.act, canal = el.dataset.canal;
    if (a === 'cx-recarregar') { await cxCarregar(true); render(); return; }
    if (a === 'cx-copiar') {
      const l = CX.links[canal]; if (!l) return;
      try { await navigator.clipboard.writeText(l.link); toast('Link copiado.'); }
      catch (x) { const i = $('cx-l-' + canal); if (i) { i.select(); toast('Selecionei o link: copie com Ctrl+C (ou Cmd+C).'); } }
      return;
    }
    if (a === 'cx-link') {
      const d = CX.dados || {}, lig = d[canal] && d[canal].conectado, oQue = canal === 'whats' ? 'o número' : 'o Instagram';
      if (lig && !confirm('Trocar ' + oQue + ' da ' + MARCA + '? O link novo vale 7 dias. Quando alguém usar, ' + oQue + ' de agora para de ser atendido pela Milla na hora.')) return;
      CX.gerando = canal; cxAviso(''); render();
      try {
        const r = await cxPede('link', { canal, trocar: !!lig });
        if (r.ok && r.j.link) { CX.links[canal] = r.j; cxAviso('Link pronto: abra agora ou mande para quem tem o login da ' + MARCA + '.', 'verde'); }
        else cxAviso(r.j.erro || 'Não consegui gerar o link agora.', 'verm');
      } catch (x) { cxAviso('Sem conexão: não consegui gerar o link.', 'verm'); }
      CX.gerando = ''; render(); return;
    }
  });
  /* quem volta da página de conexão encontra o estado novo */
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && rota().tela === 'conexoes' && CX_VE()) cxCarregar(true).then(render); });
}
if (typeof module !== 'undefined') module.exports = { cxResumo, cxRecado };
