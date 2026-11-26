/* TextSummary — estatísticas de texto em português, calculadas enquanto você digita */

const $ = (s) => document.querySelector(s);
const escapar = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const banco = {
  ler(k, padrao) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? padrao; } catch { return padrao; } },
  salvar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem storage */ } }
};

const COMUNS = new Set(('a o as os um uma uns umas de da do das dos em na no nas nos por pela pelo pelas pelos para pra com sem sob sobre entre até ' +
  'e ou mas porém que se como quando onde quem qual quais cujo porque pois então também já não sim mais menos muito muita muitos muitas pouco ' +
  'eu tu ele ela nós vós eles elas me te se lhe nos vos lhes meu minha meus minhas seu sua seus suas nosso nossa este esta isto esse essa isso ' +
  'aquele aquela aquilo ao aos à às num numa é são foi era ser estar está estão tem têm ter há havia vai vão fazer faz só ainda depois antes ' +
  'mesmo mesma cada todo toda todos todas outro outra outros outras lá aqui aí bem tão tanto assim seja sido sendo isso essa desse dessa deste desta').split(' '));

const EXEMPLO = `A cidade acordou devagar naquela manhã de inverno. O vento minuano descia pelas ruas estreitas do centro histórico, carregando o cheiro de café passado e de pão saindo do forno. Nas esquinas, os vendedores ajeitavam as bancas enquanto os primeiros ônibus cruzavam a avenida.

Marina caminhava sem pressa. Tinha o costume de observar as fachadas antigas, imaginando quem teria morado ali cem anos atrás, que histórias aquelas janelas altas teriam guardado, quantas conversas teriam escapado pelas frestas das portas de madeira.

No trabalho, porém, o ritmo era outro. As mensagens chegavam sem parar, as reuniões se acumulavam na agenda e cada tarefa concluída parecia abrir espaço para outras duas. Ainda assim, ela gostava do que fazia: construir sites para pequenos negócios do bairro, como a padaria da esquina, a oficina do seu Antônio e a floricultura da dona Lúcia, era uma forma de ajudar a cidade a continuar viva.

No fim da tarde, voltou pelo mesmo caminho. O céu estava laranja. A cidade, mais uma vez, parecia outra.`;

const palavrasDe = (t) => t.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu) || [];
const frasesDe = (t) => t.replace(/\s+/g, ' ').split(/(?<=[.!?…])\s+(?=[\p{Lu}"“«—–\d])/u).map((s) => s.trim()).filter((s) => palavrasDe(s).length);
const silabas = (p) => (p.toLowerCase().match(/[aeiouáéíóúâêôãõàü]+/g) || []).length || 1;
function duracao(seg) {
  seg = Math.round(seg);
  if (seg < 60) return `${seg} s`;
  const m = Math.floor(seg / 60), s = seg % 60;
  if (m < 60) return s ? `${m} min ${s} s` : `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}
const num = (n) => n.toLocaleString('pt-BR');

function analisar(t) {
  const palavras = palavrasDe(t);
  const frases = frasesDe(t);
  const paragrafos = t.split(/\n\s*\n|\n/).filter((p) => p.trim());
  const letras = palavras.reduce((s, p) => s + p.length, 0);
  const minusc = palavras.map((p) => p.toLowerCase());
  const unicas = new Set(minusc);
  const sil = palavras.reduce((s, p) => s + silabas(p), 0);
  const ppf = frases.length ? palavras.length / frases.length : 0;
  const spp = palavras.length ? sil / palavras.length : 0;
  // Flesch adaptado para o português (Martins et al., 1996)
  const flesch = palavras.length ? Math.max(0, Math.min(100, 248.835 - 1.015 * ppf - 84.6 * spp)) : null;
  return {
    palavras, frases, paragrafos, letras, unicas, ppf, flesch, minusc,
    chars: t.length, charsSem: t.replace(/\s/g, '').length
  };
}
function rotuloLeg(f) {
  if (f == null) return '—';
  if (f >= 75) return 'Muito fácil — leitura leve, frases curtas.';
  if (f >= 50) return 'Fácil — adequado para o público em geral.';
  if (f >= 25) return 'Difícil — frases longas ou palavras extensas.';
  return 'Muito difícil — texto técnico ou acadêmico.';
}

function atualizar() {
  const t = $('#texto').value;
  const a = analisar(t);
  const np = a.palavras.length;
  $('#contagem-viva').textContent = `${num(np)} ${np === 1 ? 'palavra' : 'palavras'} · ${num(a.chars)} caracteres`;
  $('#s-palavras').textContent = num(np);
  $('#s-chars').textContent = num(a.chars);
  $('#s-chars-sem').textContent = `${num(a.charsSem)} sem espaços`;
  $('#s-frases').textContent = num(a.frases.length);
  $('#s-paragrafos').textContent = num(a.paragrafos.length);
  $('#s-leitura').textContent = duracao((np / 200) * 60);
  $('#s-fala').textContent = duracao((np / 130) * 60);
  $('#m-ppf').textContent = a.ppf.toFixed(1).replace('.', ',');
  $('#m-lpp').textContent = (np ? a.letras / np : 0).toFixed(1).replace('.', ',');
  $('#m-unicas').textContent = num(a.unicas.size);
  $('#m-var').textContent = `${np ? Math.round((a.unicas.size / np) * 100) : 0}%`;
  $('#leg-marca').style.left = a.flesch == null ? '0' : `calc(${a.flesch}% - 2px)`;
  $('#leg-txt').textContent = a.flesch == null ? 'Escreva algo para medir.' : `${Math.round(a.flesch)}/100 · ${rotuloLeg(a.flesch)}`;

  // mais usadas
  const comuns = $('#incluir-comuns').checked;
  const cont = new Map();
  a.minusc.forEach((p) => { if ((comuns || !COMUNS.has(p)) && (p.length > 1 || comuns) && !/^\d+$/.test(p)) cont.set(p, (cont.get(p) || 0) + 1); });
  const top = [...cont].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 8);
  const max = top[0]?.[1] || 1;
  $('#top').innerHTML = top.length ? top.map(([p, n]) => `<li><span>${escapar(p)}</span><span class="barra"><i style="width:${(n / max) * 100}%"></i></span><b>${n}</b></li>`).join('') : '<li class="vazio">—</li>';

  // frases longas (mais de 30 palavras)
  const longas = a.frases.map((f) => [f, palavrasDe(f).length]).filter((x) => x[1] > 30);
  $('#n-longas').textContent = longas.length ? `(${longas.length})` : '';
  $('#longas').innerHTML = longas.length ? longas.map(([f, n]) => `<li data-frase="${escapar(f.slice(0, 40))}" data-tam="${f.length}"><small>${n} palavras</small>${escapar(f.length > 180 ? f.slice(0, 180) + '…' : f)}</li>`).join('')
    : `<li class="vazio">${np ? 'Nenhuma frase com mais de 30 palavras. 👍' : '—'}</li>`;

  // meta
  const meta = +$('#meta').value;
  const barra = $('#meta-barra');
  barra.hidden = !meta;
  if (meta) { barra.querySelector('i').style.width = `${Math.min(100, (np / meta) * 100)}%`; barra.classList.toggle('ok', np >= meta); }

  ultimo = a;
}
let ultimo, salvarTimer;
$('#texto').addEventListener('input', () => {
  atualizar();
  clearTimeout(salvarTimer); salvarTimer = setTimeout(() => banco.salvar('ts_texto', $('#texto').value), 400);
});
$('#incluir-comuns').addEventListener('change', atualizar);
$('#meta').addEventListener('input', () => { banco.salvar('ts_meta', $('#meta').value); atualizar(); });

// clicar numa frase longa seleciona ela no editor
$('#longas').addEventListener('click', (e) => {
  const li = e.target.closest('[data-frase]'); if (!li) return;
  const ta = $('#texto'), pos = ta.value.indexOf(li.dataset.frase.slice(0, 25));
  if (pos < 0) return;
  ta.focus(); ta.setSelectionRange(pos, pos + +li.dataset.tam);
});

$('#exemplo').addEventListener('click', () => { $('#texto').value = EXEMPLO; $('#texto').dispatchEvent(new Event('input')); toast('Texto de exemplo carregado'); });
let confirmarLimpar = false, timerLimpar;
$('#limpar').addEventListener('click', (e) => {
  if (!$('#texto').value) return;
  if (!confirmarLimpar) { confirmarLimpar = true; e.target.textContent = 'Confirmar?'; timerLimpar = setTimeout(() => { confirmarLimpar = false; e.target.textContent = 'Limpar'; }, 3000); return; }
  clearTimeout(timerLimpar); confirmarLimpar = false; e.target.textContent = 'Limpar';
  $('#texto').value = ''; $('#texto').dispatchEvent(new Event('input')); $('#texto').focus();
});
$('#arquivo').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  if (f.size > 2 * 1024 * 1024) { toast('Arquivo grande demais (máx. 2 MB)'); return; }
  $('#texto').value = await f.text(); $('#texto').dispatchEvent(new Event('input')); toast(`"${f.name}" carregado`); e.target.value = '';
});
$('#copiar').addEventListener('click', async () => {
  const a = ultimo, np = a.palavras.length;
  if (!np) { toast('Escreva ou cole um texto primeiro'); return; }
  const rel = [
    'Relatório do texto — TextSummary',
    `Palavras: ${num(np)}`, `Caracteres: ${num(a.chars)} (${num(a.charsSem)} sem espaços)`,
    `Frases: ${a.frases.length} · Parágrafos: ${a.paragrafos.length}`,
    `Leitura: ${$('#s-leitura').textContent} · Fala: ${$('#s-fala').textContent}`,
    `Palavras únicas: ${a.unicas.size} · Média de ${$('#m-ppf').textContent} palavras por frase`,
    `Legibilidade: ${$('#leg-txt').textContent}`,
    `Mais usadas: ${[...$('#top').querySelectorAll('li')].map((li) => li.querySelector('span')?.textContent + ' (' + li.querySelector('b')?.textContent + ')').filter((x) => !x.includes('undefined')).join(', ')}`
  ].join('\n');
  try { await navigator.clipboard.writeText(rel); toast('Relatório copiado'); } catch { toast('Não foi possível copiar'); }
});

let timerToast;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(timerToast); timerToast = setTimeout(() => { t.hidden = true; }, 2400); }

$('#texto').value = banco.ler('ts_texto', EXEMPLO);
$('#meta').value = banco.ler('ts_meta', '') || '';
atualizar();
