class Component extends DCLogic {
  state = { servico: 'carreto', de: '', para: '', itens: '', quando: '', escada: false, flutua: false };
  palco = (el) => { this.el = el; };
  componentDidUpdate(p, ant) {
    if (ant && ant.servico !== this.state.servico) this.trocarCarga(this.state.servico);
  }
  // botão fixo: aparece só quando nem a abertura nem o formulário estão na tela
  componentDidMount() {
    const raiz = this.el && this.el.closest('#topo');
    if (!raiz || !window.IntersectionObserver) return;
    const naTela = new Set();
    this.olho = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? naTela.add(e.target) : naTela.delete(e.target)));
      const flutua = naTela.size === 0;
      if (flutua !== this.state.flutua) this.setState({ flutua });
    });
    [raiz.querySelector('main').firstElementChild, raiz.querySelector('#orcamento'), raiz.querySelector('footer')].forEach((n) => this.olho.observe(n));
  }
  componentWillUnmount() { (this.fila || []).forEach((a) => a.cancel()); if (this.olho) this.olho.disconnect(); }
  // A picape arranca, a carga antiga fica para trás e a nova cai peça por peça, afundando a suspensão.
  trocarCarga(novo) {
    const el = this.el;
    if (!el || !el.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const nome = novo[0].toUpperCase() + novo.slice(1);
    const u = el.clientWidth / 720;
    const itens = [...el.querySelectorAll('[data-carga]')];
    const corpo = el.querySelector('[data-corpo]');
    const cinta = el.querySelector('[data-cinta]');
    const agora = new Map([...itens, corpo, cinta].map((n) => {
      const c = getComputedStyle(n);
      return [n, { transform: c.transform === 'none' ? 'translate(0px, 0px)' : c.transform, opacity: c.opacity }];
    }));
    // opacidade antes do clique: a que estava animando ou a da carga anterior
    const antes = this.carga || 'Carreto';
    const correndo = new Set((this.fila || []).filter((a) => a.playState === 'running').map((a) => a.effect.target));
    (this.fila || []).forEach((a) => a.cancel());
    this.fila = [];
    const toca = (n, quadros, op) => { const a = n.animate(quadros, { fill: 'backwards', ...op }); this.fila.push(a); return a; };
    const visivel = (n, k) => (correndo.has(n) ? +agora.get(n).opacity : k === antes ? 1 : 0);
    this.carga = nome;

    // 1. carga antiga sai para trás
    itens.filter((n) => n.dataset.carga !== nome).forEach((n, i) => {
      const o = visivel(n, n.dataset.carga);
      if (o < 0.02) return;
      const de = correndo.has(n) ? agora.get(n).transform : 'translate(0px, 0px)';
      toca(n, [
        { transform: de, opacity: o, easing: 'cubic-bezier(.3,0,.7,.4)' },
        { transform: `translate(${-30 * u}px, ${-70 * u}px) rotate(-5deg)`, opacity: 1, offset: 0.45, easing: 'cubic-bezier(.3,.3,.8,.8)' },
        { transform: `translate(${-250 * u}px, ${-130 * u}px) rotate(-24deg)`, opacity: 0 },
      ], { duration: 520, delay: (i % 5) * 45 });
    });
    const temCinta = correndo.has(cinta) ? +agora.get(cinta).opacity : antes === 'Moto' ? 1 : 0;
    if (nome !== 'Moto' && temCinta > 0.02) toca(cinta, [{ opacity: temCinta }, { opacity: 0 }], { duration: 120 });

    // 2. a rua anda: cidade, faixa e rodas dão voltas completas e param no mesmo lugar
    const viagem = 1150;
    const curva = 'cubic-bezier(.45,0,.3,1)';
    toca(el.querySelector('[data-cidade]'), [{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], { duration: viagem, easing: curva });
    toca(el.querySelector('[data-pista]'), [{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], { duration: viagem, easing: curva });
    el.querySelectorAll('[data-roda]').forEach((n) => toca(n, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(1080deg)' }], { duration: viagem, easing: curva }));

    // 3. carga nova
    const batidas = [];
    const novos = itens.filter((n) => n.dataset.carga === nome);
    if (nome === 'Moto') {
      const t0 = 620, dur = 760;
      novos.forEach((n) => {
        const q = [];
        for (let i = 0; i <= 30; i++) {
          const t = i / 30, s = 1 - Math.pow(1 - t, 2.4);
          const sobe = Math.max(0, 1 - s / 0.72);
          q.push({ transform: `translate(${(-300 * (1 - s)) * u}px, ${(34 * sobe - 26 * Math.sin(Math.PI * Math.min(1, s))) * u}px) rotate(${-15 * Math.sin(Math.PI * Math.min(1, s * 0.98 + 0.02)) * (1 - s * 0.4)}deg)`, opacity: Math.min(1, t * 3.4) });
        }
        toca(n, q, { duration: dur, delay: t0 });
      });
      batidas.push([t0 + dur * 0.55, 5], [t0 + dur * 0.92, 4]);
      toca(cinta, [{ opacity: 0, clipPath: 'inset(64% 0 0 0)' }, { opacity: 1, clipPath: 'inset(64% 0 0 0)', offset: 0.05 }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], { duration: 260, delay: t0 + dur + 60, easing: 'ease-out' });
      batidas.push([t0 + dur + 300, 2.5]);
    } else {
      novos.forEach((n, i) => {
        const peso = n.offsetHeight / u > 170 ? 7 : n.offsetHeight / u > 90 ? 5 : 2.6;
        const t0 = 640 + i * 135, queda = 400, quique = 190;
        const alto = 330, giro = (i % 2 ? 1 : -1) * 7, q = [];
        for (let j = 0; j <= 40; j++) {
          const t = (j / 40) * (queda + quique);
          let y, g, o = 1;
          if (t <= queda) { const f = t / queda; y = -alto * (1 - f * f); g = giro * (1 - f * f); o = Math.min(1, f * 3.2); }
          else { const f = (t - queda) / quique; y = -9 * 4 * f * (1 - f); g = -giro * 0.16 * Math.sin(Math.PI * f); }
          q.push({ transform: `translate(0px, ${y * u}px) rotate(${g}deg)`, opacity: o });
        }
        toca(n, q, { duration: queda + quique, delay: t0 });
        batidas.push([t0 + queda, peso]);
      });
    }

    // 4. suspensão: soma de molas amortecidas, mais o empino da arrancada e o mergulho da freada
    const fim = Math.max(...batidas.map((b) => b[0])) + 650, n = Math.round(fim / 16), q = [];
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * fim, some = Math.min(1, (fim - t) / 200);
      let y = 0, g = 0;
      for (const [tb, peso] of batidas) {
        const d = (t - tb) / 1000;
        if (d > 0) { const m = Math.exp(-7.5 * d) * Math.sin(21 * d); y += peso * 1.5 * m; g -= peso * 0.14 * m; }
      }
      const a = t / viagem;
      if (a < 1) g += -1.5 * Math.sin(2 * Math.PI * Math.pow(a, 0.8)) * Math.sin(Math.PI * a);
      const x = a < 1 ? 12 * Math.sin(Math.PI * a) * Math.sin(Math.PI * a) : 0;
      q.push({ transform: `translate(${x * 0.4 * u}px, ${y * some * u}px) rotate(${g * some}deg)` });
    }
    toca(corpo, q, { duration: fim });
  }
  renderVals() {
    const s = this.state;
    const nomes = { carreto: 'carreto ou mudança', descarte: 'descarte', moto: 'guincho de moto' };
    const temDestino = s.servico !== 'descarte';
    const temEscada = s.servico !== 'moto';
    const item = {
      carreto: ['O que vai ser levado', 'Ex.: geladeira e sofá', 'O que é: '],
      descarte: ['O que vai ser descartado', 'Ex.: 10 sacos de entulho', 'O que é: '],
      moto: ['Qual é a moto', 'Ex.: CG 160, não liga', 'Moto: '],
    }[s.servico];
    const linhas = ['Oi, SYG! Vim pelo site e quero um orçamento de ' + nomes[s.servico] + '.'];
    if (s.de.trim()) linhas.push('Retirada: ' + s.de.trim());
    if (temDestino && s.para.trim()) linhas.push('Destino: ' + s.para.trim());
    if (s.itens.trim()) linhas.push(item[2] + s.itens.trim());
    if (s.quando.trim()) linhas.push('Para quando: ' + s.quando.trim());
    if (temEscada && s.escada) linhas.push('Tem escada no caminho.');
    linhas.push('Vou mandar as fotos por aqui.');
    const bg = (k) => (s.servico === k ? '#2b0d1e' : '#ffe0ee');
    const fg = (k) => (s.servico === k ? '#ffffff' : '#2b0d1e');
    const hb = (k) => (s.servico === k ? '#f4c588' : '#4b1f38');
    const hf = (k) => (s.servico === k ? '#2b0d1e' : '#ffffff');
    const o = (k) => (s.servico === k ? 1 : 0);
    return {
      heroCarreto: () => this.setState({ servico: 'carreto' }),
      heroDescarte: () => this.setState({ servico: 'descarte' }),
      heroMoto: () => this.setState({ servico: 'moto' }),
      hbCarreto: hb('carreto'), hbDescarte: hb('descarte'), hbMoto: hb('moto'),
      hfCarreto: hf('carreto'), hfDescarte: hf('descarte'), hfMoto: hf('moto'),
      oCarreto: o('carreto'), oDescarte: o('descarte'), oMoto: o('moto'), palco: this.palco,
      vaiCarreto: () => this.setState({ servico: 'carreto' }),
      vaiDescarte: () => this.setState({ servico: 'descarte' }),
      vaiMoto: () => this.setState({ servico: 'moto' }),
      temEscada, lItens: item[0], pItens: item[1], quando: s.quando, flutua: s.flutua,
      setQuando: (e) => this.setState({ quando: e.target.value }),
      pickCarreto: () => this.setState({ servico: 'carreto' }),
      pickDescarte: () => this.setState({ servico: 'descarte' }),
      pickMoto: () => this.setState({ servico: 'moto' }),
      onCarreto: s.servico === 'carreto', onDescarte: s.servico === 'descarte', onMoto: s.servico === 'moto',
      bgCarreto: bg('carreto'), fgCarreto: fg('carreto'),
      bgDescarte: bg('descarte'), fgDescarte: fg('descarte'),
      bgMoto: bg('moto'), fgMoto: fg('moto'),
      temDestino, de: s.de, para: s.para, itens: s.itens, escada: s.escada,
      setDe: (e) => this.setState({ de: e.target.value }),
      setPara: (e) => this.setState({ para: e.target.value }),
      setItens: (e) => this.setState({ itens: e.target.value }),
      setEscada: (e) => this.setState({ escada: e.target.checked }),
      link: 'https://wa.me/5511947122489?text=' + encodeURIComponent(linhas.join('\n')),
    };
  }
}
